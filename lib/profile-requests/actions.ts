"use server"

import { headers } from "next/headers"

import { uniqueCatalogOptions } from "@/lib/content/catalog"
import { deliverProfileRequest } from "@/lib/profile-requests/send"
import { createAdminClient } from "@/lib/supabase/admin"
import { getCities, getSpecialties } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"
import type { FacilityType } from "@/types/database"

const facilityTypes = new Set<FacilityType>(["hospital", "clinic", "practice", "laboratory", "pharmacy", "other"])
const hits = new Map<string, number[]>()

export type ProfileRequestInput = {
  kind: string
  name: string
  citySlug: string
  specialtySlug?: string
  facilityType?: string
  phone: string
  email: string
  address?: string
  website?: string
  description?: string
  acceptsNhif?: boolean
  acceptsChildren?: boolean
  onlineConsultation?: boolean
  company?: string
}

function clip(value: string | undefined, max: number) {
  return (value ?? "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max)
}

function paragraph(value: string | undefined, max: number) {
  return (value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max)
}

function limited(key: string) {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((time) => now - time < 10 * 60 * 1000)
  if (recent.length >= 5) {
    hits.set(key, recent)
    return true
  }
  recent.push(now)
  hits.set(key, recent)
  return false
}

export async function submitProfileRequest(
  input: ProfileRequestInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (clip(input.company, 200)) return { ok: true }

  const kind = input.kind === "facility" ? "facility" : input.kind === "doctor" ? "doctor" : ""
  const name = clip(input.name, 200)
  const citySlug = clip(input.citySlug, 80)
  const specialtySlug = clip(input.specialtySlug, 80)
  const facilityType = clip(input.facilityType, 40)
  const phone = clip(input.phone, 40)
  const email = clip(input.email, 160).toLowerCase()
  const address = clip(input.address, 300)
  const website = clip(input.website, 300)
  const description = paragraph(input.description, 4000)

  if (!kind) return { ok: false, error: "Изберете специалист или заведение." }
  if (name.length < 2) return { ok: false, error: "Въведете име." }
  if (!citySlug) return { ok: false, error: "Изберете град." }
  if (kind === "doctor" && !specialtySlug) return { ok: false, error: "Изберете специалност." }
  if (kind === "facility" && !facilityTypes.has(facilityType as FacilityType)) {
    return { ok: false, error: "Изберете тип заведение." }
  }
  if ((phone.match(/\d/g) ?? []).length < 6) return { ok: false, error: "Въведете телефон за връзка." }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Имейлът не е валиден." }
  if (website && !/^https?:\/\/\S+$/i.test(website)) {
    return { ok: false, error: "Уебсайтът трябва да започва с http:// или https://." }
  }

  const [cities, specialties] = await Promise.all([safeQuery(getCities, []), safeQuery(getSpecialties, [])])
  const cityOptions = uniqueCatalogOptions(cities, [], "city")
  const specialtyOptions = uniqueCatalogOptions(specialties, [], "specialty")
  const city = cityOptions.find((item) => item.slug === citySlug || item.aliases.includes(citySlug))
  const specialty = specialtyOptions.find((item) => item.slug === specialtySlug || item.aliases.includes(specialtySlug))
  if (!city) return { ok: false, error: "Изберете град от списъка." }
  if (kind === "doctor" && !specialty) return { ok: false, error: "Изберете специалност от списъка." }

  const headerStore = await headers()
  const ip = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (limited(ip)) return { ok: false, error: "Изпратихте няколко заявки за кратко. Опитайте след малко." }

  const admin = createAdminClient()
  const { error } = await admin.from("profile_requests").insert({
    kind,
    name,
    city_slug: city.slug,
    specialty_slug: kind === "doctor" ? specialty?.slug ?? null : null,
    facility_type: kind === "facility" ? (facilityType as FacilityType) : null,
    phone,
    email,
    address: address || null,
    website: website || null,
    description: description || null,
    accepts_nhif: Boolean(input.acceptsNhif),
    accepts_children: Boolean(input.acceptsChildren),
    online_consultation: Boolean(input.onlineConsultation),
    status: "pending",
  })
  if (error) return { ok: false, error: "Заявката не беше записана. Опитайте отново." }

  const facilityLabels: Record<FacilityType, string> = {
    hospital: "Болница",
    clinic: "Медицински център",
    practice: "Практика",
    laboratory: "Лаборатория",
    pharmacy: "Аптека",
    other: "Лечебно заведение",
  }

  try {
    await deliverProfileRequest({
      kind,
      name,
      city: city.name,
      specialty: specialty?.name ?? "",
      facilityType: kind === "facility" ? facilityLabels[facilityType as FacilityType] : "",
      phone,
      email,
      address,
      website,
      description,
      acceptsNhif: Boolean(input.acceptsNhif),
      acceptsChildren: Boolean(input.acceptsChildren),
      onlineConsultation: Boolean(input.onlineConsultation),
    })
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "Имейлът не беше изпратен."
    return { ok: false, error: `${message} Заявката е записана.` }
  }

  return { ok: true }
}
