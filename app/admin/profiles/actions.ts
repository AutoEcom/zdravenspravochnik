"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { checkedSlugValues, slugOptions } from "@/app/admin/profiles/query"
import { getSessionProfile } from "@/lib/auth/session"
import { slugifyTitle } from "@/lib/content/slug"
import { createAdminClient } from "@/lib/supabase/admin"
import { getCities, getSpecialties } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"
import type { DoctorInsert, DoctorUpdate, FacilityInsert, FacilityType, FacilityUpdate, PublishStatus, WorkingHours } from "@/types/database"

export type ProfileFormState = { ok: boolean; message: string } | null

const statuses = new Set<PublishStatus>(["draft", "published", "archived"])
const facilityTypes = new Set<FacilityType>(["hospital", "clinic", "practice", "laboratory", "pharmacy", "other"])

function textValue(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max)
}

function flag(formData: FormData, key: string) {
  return formData.get(key) === "on"
}

function slugList(formData: FormData, key: string) {
  return [...new Set(formData.getAll(key).map((value) => String(value).trim()).filter((value) => value && value.length <= 80 && !/[,{}()"\\]/.test(value)))].slice(0, 40)
}

function optionalEmail(value: string) {
  if (!value) return { value: null as string | null }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { error: "Имейлът не е валиден." }
  return { value }
}

function optionalWebsite(value: string) {
  if (!value) return { value: null as string | null }
  if (!/^https?:\/\/\S+$/i.test(value)) return { error: "Уебсайтът трябва да започва с http:// или https://." }
  return { value }
}

function optionalHttps(value: string) {
  if (!value) return { value: null as string | null }
  if (!/^https:\/\/\S+$/i.test(value)) return { error: "Снимката трябва да е адрес с https://." }
  return { value }
}

const hourDays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const

function parseHours(formData: FormData): { hours: WorkingHours } | { error: string } {
  const hours: WorkingHours = {}
  for (const day of hourDays) {
    const closed = formData.get(`${day}_closed`) === "on"
    const open = String(formData.get(`${day}_open`) ?? "").trim()
    const close = String(formData.get(`${day}_close`) ?? "").trim()
    const clock = (value: string) => {
      const match = /^(\d{2}:\d{2})(?::\d{2})?$/.exec(value)
      return value === "" ? "" : match?.[1] ?? null
    }
    const openTime = clock(open)
    const closeTime = clock(close)
    if (openTime === null || closeTime === null) return { error: "Работното време трябва да е във формат ЧЧ:ММ." }
    if (closed) hours[day] = { closed: true, open: null, close: null }
    else if (openTime || closeTime) hours[day] = { closed: false, open: openTime || null, close: closeTime || null }
  }
  return { hours }
}

const reservedSlugs = new Set([
  "add",
  "admin",
  "articles",
  "auth",
  "biskvitki",
  "claim",
  "dashboard",
  "kontakti",
  "login",
  "novini",
  "obshti-usloviya",
  "otgovornost",
  "politika-za-poveritelnost",
  "search",
  "specialisti",
  "za-nas",
  "zavedenia",
])

async function storedSlugs(requested: string[], current: string[], mode: "city" | "specialty") {
  const rows = mode === "city" ? await safeQuery(getCities, []) : await safeQuery(getSpecialties, [])
  return checkedSlugValues(slugOptions(rows, current, mode), requested, current)
}

export async function saveProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const { user, profile } = await getSessionProfile()
  if (!user || profile?.role !== "admin") return { ok: false, message: "Само администратор може да редактира профили." }

  const kind = String(formData.get("kind") ?? "")
  const id = String(formData.get("id") ?? "").trim()
  const intent = String(formData.get("intent") ?? "save")
  const creating = String(formData.get("mode") ?? "") === "create" || intent === "create"
  if (kind !== "doctor" && kind !== "facility") return { ok: false, message: "Профилът не е намерен." }
  if (!creating && !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, message: "Профилът не е намерен." }

  const name = textValue(formData, "name", 200)
  const title = textValue(formData, "title", 120)
  const shortDescription = textValue(formData, "short_description", 600)
  const description = textValue(formData, "description", 20000)
  const phone = textValue(formData, "phone", 40)
  const email = optionalEmail(textValue(formData, "email", 160))
  const website = optionalWebsite(textValue(formData, "website", 300))
  const photo = optionalHttps(textValue(formData, "photo_url", 500))
  const address = textValue(formData, "address", 300)
  const statusValue = intent === "archive" ? "archived" : String(formData.get("status") ?? "")
  const status = statuses.has(statusValue as PublishStatus) ? (statusValue as PublishStatus) : null
  const slug = slugifyTitle(textValue(formData, "slug", 160) || name, 160)
  const requestedCities = slugList(formData, "cities")
  const requestedSpecialties = slugList(formData, "specialties")

  if (!name) return { ok: false, message: kind === "doctor" ? "Въведете име." : "Въведете име на заведението." }
  if (!status) return { ok: false, message: "Изберете статус." }
  if ("error" in email && email.error) return { ok: false, message: email.error }
  if ("error" in website && website.error) return { ok: false, message: website.error }
  if ("error" in photo && photo.error) return { ok: false, message: photo.error }
  if (creating && !slug) return { ok: false, message: "Въведете адрес на профила." }
  if (creating && reservedSlugs.has(slug)) return { ok: false, message: "Този адрес е запазен за страница на сайта." }
  if (creating && requestedCities.length === 0) return { ok: false, message: "Изберете поне един град." }
  if (creating && kind === "doctor" && requestedSpecialties.length === 0) {
    return { ok: false, message: "Изберете поне една специалност." }
  }
  const parsedHours = parseHours(formData)
  if (!("hours" in parsedHours)) return { ok: false, message: parsedHours.error }

  const admin = createAdminClient()
  const shared = {
    short_description: shortDescription || null,
    phone: phone || null,
    email: email.value,
    website: website.value,
    address: address || null,
    photo_url: photo.value,
    accepts_nhif: flag(formData, "accepts_nhif"),
    accepts_children: flag(formData, "accepts_children"),
    online_consultation: flag(formData, "online_consultation"),
    is_featured: flag(formData, "is_featured"),
    is_premium: flag(formData, "is_premium"),
    working_hours: parsedHours.hours,
    status,
  }

  if (creating && (await slugTaken(admin, slug))) return { ok: false, message: "Този адрес вече се използва." }

  if (kind === "doctor") {
    const cities = await storedSlugs(requestedCities, creating ? [] : await currentSlugs(admin, "doctors", id, "cities"), "city")
    const specialties = await storedSlugs(
      requestedSpecialties,
      creating ? [] : await currentSlugs(admin, "doctors", id, "specialties"),
      "specialty",
    )
    if (creating) {
      const payload: DoctorInsert = {
        ...shared,
        slug,
        title: title || null,
        full_name: name,
        bio: description || null,
        cities,
        specialties,
        source: "site",
      }
      const { data, error } = await admin.from("doctors").insert(payload).select("id, slug, status").single()
      if (error || !data?.id || !data.slug) return { ok: false, message: insertFailure(error) }
      const saved = await admin.from("doctors").select("id, slug, status").eq("id", data.id).maybeSingle()
      if (saved.error || !saved.data) {
        return { ok: false, message: `Профилът е записан с адрес /${data.slug}, но не се зарежда за редакция.` }
      }
      revalidateProfile(saved.data.slug)
      redirect(`/admin/profiles/doctor/${saved.data.id}`)
    }

    const { data: current, error: loadError } = await admin.from("doctors").select("slug").eq("id", id).maybeSingle()
    if (loadError || !current) return { ok: false, message: "Профилът не е намерен." }
    const payload: DoctorUpdate = {
      ...shared,
      title: title || null,
      full_name: name,
      bio: description || null,
      cities,
      specialties,
    }
    const { error } = await admin.from("doctors").update(payload).eq("id", id)
    if (error) return { ok: false, message: "Записът не мина." }
    revalidateProfile(current.slug)
    return { ok: true, message: status === "archived" ? "Профилът е архивиран." : "Профилът е запазен." }
  }

  const facilityTypeValue = String(formData.get("facility_type") ?? "")
  if (!facilityTypes.has(facilityTypeValue as FacilityType)) {
    return { ok: false, message: "Изберете тип заведение." }
  }

  const cities = await storedSlugs(requestedCities, creating ? [] : await currentSlugs(admin, "facilities", id, "cities"), "city")
  const specialties = await storedSlugs(
    requestedSpecialties,
    creating ? [] : await currentSlugs(admin, "facilities", id, "specialties"),
    "specialty",
  )
  if (creating) {
    const payload: FacilityInsert = {
      ...shared,
      slug,
      name,
      facility_type: facilityTypeValue as FacilityType,
      description: description || null,
      cities,
      specialties,
      source: "site",
    }
    const { data, error } = await admin.from("facilities").insert(payload).select("id, slug, status").single()
    if (error || !data?.id || !data.slug) return { ok: false, message: insertFailure(error) }
    const saved = await admin.from("facilities").select("id, slug, status").eq("id", data.id).maybeSingle()
    if (saved.error || !saved.data) {
      return { ok: false, message: `Профилът е записан с адрес /${data.slug}, но не се зарежда за редакция.` }
    }
    revalidateProfile(saved.data.slug)
    redirect(`/admin/profiles/facility/${saved.data.id}`)
  }

  const { data: current, error: loadError } = await admin.from("facilities").select("slug").eq("id", id).maybeSingle()
  if (loadError || !current) return { ok: false, message: "Профилът не е намерен." }
  const payload: FacilityUpdate = {
    ...shared,
    name,
    facility_type: facilityTypeValue as FacilityType,
    description: description || null,
    cities,
    specialties,
  }
  const { error } = await admin.from("facilities").update(payload).eq("id", id)
  if (error) return { ok: false, message: "Записът не мина." }
  revalidateProfile(current.slug)
  return { ok: true, message: status === "archived" ? "Профилът е архивиран." : "Профилът е запазен." }
}

function insertFailure(error: { message?: string } | null) {
  const detail = error?.message?.replace(/\s+/g, " ").trim().slice(0, 180)
  return detail ? `Профилът не беше създаден. ${detail}` : "Профилът не беше създаден."
}

async function currentSlugs(
  admin: ReturnType<typeof createAdminClient>,
  table: "doctors" | "facilities",
  id: string,
  column: "cities" | "specialties",
) {
  const { data } = await admin.from(table).select("cities, specialties").eq("id", id).maybeSingle()
  const value = data?.[column]
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []
}

async function slugTaken(admin: ReturnType<typeof createAdminClient>, slug: string) {
  const [doctors, facilities, articles] = await Promise.all([
    admin.from("doctors").select("id").eq("slug", slug).maybeSingle(),
    admin.from("facilities").select("id").eq("slug", slug).maybeSingle(),
    admin.from("articles").select("id").eq("slug", slug).maybeSingle(),
  ])
  return Boolean(doctors.data || facilities.data || articles.data)
}

export async function deleteProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const { user, profile } = await getSessionProfile()
  if (!user || profile?.role !== "admin") return { ok: false, message: "Само администратор може да изтрива профили." }

  const kind = String(formData.get("kind") ?? "")
  const id = String(formData.get("id") ?? "").trim()
  if ((kind !== "doctor" && kind !== "facility") || !/^[0-9a-f-]{36}$/i.test(id)) {
    return { ok: false, message: "Профилът не е намерен." }
  }
  if (formData.get("confirm_delete") !== "yes") return { ok: false, message: "Потвърдете изтриването." }

  const admin = createAdminClient()
  const table = kind === "doctor" ? "doctors" : "facilities"
  const { data: current, error: loadError } = await admin.from(table).select("slug").eq("id", id).maybeSingle()
  if (loadError || !current) return { ok: false, message: "Профилът не е намерен." }

  const { error: claimError } = await admin.from("claim_requests").delete().eq("target_type", kind).eq("target_id", id)
  if (claimError) return { ok: false, message: "Профилът не беше изтрит." }

  const { error } = await admin.from(table).delete().eq("id", id)
  if (error) return { ok: false, message: "Профилът не беше изтрит." }

  revalidateProfile(current.slug)
  redirect("/admin/profiles")
}

function revalidateProfile(slug: string) {
  revalidatePath("/admin/profiles")
  revalidatePath(`/${slug}`)
  revalidatePath("/specialisti")
  revalidatePath("/zavedenia")
  revalidatePath("/search")
  revalidatePath("/")
  revalidatePath("/sitemap.xml")
}
