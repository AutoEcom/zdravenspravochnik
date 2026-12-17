"use server"

import { revalidatePath } from "next/cache"

import { premiumDashboardOpen } from "@/lib/billing/status"
import { getSessionProfile } from "@/lib/auth/session"
import { findCatalogOption, getSearchOptions } from "@/lib/content/catalog"
import { galleryLimit, galleryPhotoMaxBytes, profilePhotoMaxBytes } from "@/lib/premium/media"
import { createAdminClient } from "@/lib/supabase/admin"
import type { WorkingHours } from "@/types/database"

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const
const imageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
])
const bucket = "profile-media"

type ActionState = { ok: boolean; message: string }
type Kind = "doctor" | "facility"

function textValue(formData: FormData, key: string, max: number) {
  const value = String(formData.get(key) ?? "").trim()
  if (!value) return null
  return value.slice(0, max)
}

function parseHours(formData: FormData): { hours: WorkingHours } | { error: string } {
  const hours: WorkingHours = {}
  for (const day of days) {
    const closed = formData.get(`${day}_closed`) === "on"
    const open = String(formData.get(`${day}_open`) ?? "").trim()
    const close = String(formData.get(`${day}_close`) ?? "").trim()
    const validTime = (value: string) => value === "" || /^\d{2}:\d{2}$/.test(value)
    if (!validTime(open) || !validTime(close)) return { error: "Работното време трябва да е във формат ЧЧ:ММ." }
    if (closed) hours[day] = { closed: true, open: null, close: null }
    else if (open || close) hours[day] = { closed: false, open: open || null, close: close || null }
  }
  return { hours }
}

function cleanWebsite(value: string | null) {
  if (!value) return { value: null as string | null }
  if (!/^https?:\/\//i.test(value)) return { error: "Уебсайтът трябва да започва с http:// или https://." }
  return { value }
}

function cleanEmail(value: string | null) {
  if (!value) return { value: null as string | null }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { error: "Въведете валиден имейл за профила." }
  return { value }
}

function premiumDbMessage(error: { message?: string } | null, fallback: string) {
  const message = error?.message ?? ""
  if (/gallery|services|meta_title|meta_description|profile-media|profile_view_days|subscription_status|schema cache|bucket/i.test(message)) {
    return "Базата още няма полетата или хранилището за Premium. Пуснете миграциите 014, 015 и 016 в Supabase."
  }
  return fallback
}

function target(formData: FormData) {
  const kind = String(formData.get("kind") ?? "")
  const id = String(formData.get("id") ?? "")
  if ((kind !== "doctor" && kind !== "facility") || !/^[0-9a-f-]{36}$/i.test(id)) return null
  return { kind: kind as Kind, id }
}

type OwnedProfile = {
  admin: ReturnType<typeof createAdminClient>
  row: {
    id: string
    slug: string
    is_premium: boolean
    subscription_status: string | null
    gallery: string[] | null
    photo_url: string | null
    specialties: string[] | null
  }
}

async function ownedPremium(kind: Kind, id: string, userId: string): Promise<{ error: string } | OwnedProfile> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from(kind === "doctor" ? "doctors" : "facilities")
    .select("id, slug, is_premium, subscription_status, gallery, photo_url, specialties")
    .eq("id", id)
    .eq("claimed_by", userId)
    .eq("is_claimed", true)
    .maybeSingle()
  if (error) return { error: premiumDbMessage(error, "Профилът не беше зареден.") }
  if (!data) return { error: "Нямате достъп до този профил." }
  if (!premiumDashboardOpen(data.is_premium, data.subscription_status)) return { error: "Този редактор е за Premium." }
  return { admin, row: data }
}

function refresh(kind: Kind, id: string, slug: string) {
  revalidatePath(`/${slug}`)
  revalidatePath("/dashboard")
  revalidatePath(`/dashboard/${kind}/${id}`)
  revalidatePath(`/dashboard/${kind}/${id}/premium`)
}

function servicesFrom(formData: FormData) {
  return [...new Set(
    String(formData.get("services") ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim().slice(0, 80))
      .filter(Boolean)
  )].slice(0, 12)
}

async function readImage(
  formData: FormData,
  limit: number,
  tooBig: string
): Promise<{ error: string } | { file: File; ext: string; bytes: Uint8Array }> {
  const file = formData.get("photo")
  if (!(file instanceof File) || file.size === 0) return { error: "Изберете снимка." }
  if (file.size > limit) return { error: tooBig }
  const ext = imageTypes.get(file.type)
  if (!ext) return { error: "Снимката трябва да е JPEG, PNG или WebP." }
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength > limit) return { error: tooBig }
  return { file, ext, bytes }
}

async function specialtiesFrom(formData: FormData, existing: string[]) {
  const { specialties } = await getSearchOptions()
  const next: string[] = []
  for (const raw of formData.getAll("specialties")) {
    const value = String(raw).trim()
    if (!value) continue
    const match = findCatalogOption(specialties, value)
    const slug = match?.slug ?? (existing.includes(value) ? value : null)
    if (slug && !next.includes(slug)) next.push(slug)
  }
  if (next.length > 12) return { error: "Изберете до 12 специалности." }
  return { specialties: next }
}

function publicUrl(path: string) {
  const admin = createAdminClient()
  const url = admin.storage.from(bucket).getPublicUrl(path).data.publicUrl
  return `${url}?v=${Date.now()}`
}

export async function savePremiumProfile(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const { user } = await getSessionProfile()
  if (!user) return { ok: false, message: "Нямате достъп до това табло." }
  const input = target(formData)
  if (!input) return { ok: false, message: "Невалиден профил." }
  const owned = await ownedPremium(input.kind, input.id, user.id)
  if ("error" in owned) return { ok: false, message: owned.error }

  const website = cleanWebsite(textValue(formData, "website", 300))
  if ("error" in website && website.error) return { ok: false, message: website.error }
  const email = cleanEmail(textValue(formData, "email", 200))
  if ("error" in email && email.error) return { ok: false, message: email.error }
  const parsedHours = parseHours(formData)
  if (!("hours" in parsedHours)) return { ok: false, message: parsedHours.error }
  const specialties = await specialtiesFrom(formData, owned.row.specialties ?? [])
  if ("error" in specialties) return { ok: false, message: specialties.error ?? "Изберете до 12 специалности." }

  const shared = {
    short_description: textValue(formData, "short_description", 280),
    meta_title: textValue(formData, "meta_title", 70),
    meta_description: textValue(formData, "meta_description", 160),
    phone: textValue(formData, "phone", 40),
    email: email.value,
    website: website.value,
    working_hours: parsedHours.hours,
    accepts_nhif: formData.get("accepts_nhif") === "on",
    accepts_children: formData.get("accepts_children") === "on",
    online_consultation: formData.get("online_consultation") === "on",
    services: servicesFrom(formData),
    specialties: specialties.specialties,
  }
  const description = textValue(formData, "description", 5000)
  const error = input.kind === "doctor"
    ? (await owned.admin.from("doctors").update({ ...shared, bio: description }).eq("id", input.id)).error
    : (await owned.admin.from("facilities").update({ ...shared, description }).eq("id", input.id)).error
  if (error) return { ok: false, message: premiumDbMessage(error, "Профилът не беше запазен.") }
  refresh(input.kind, input.id, owned.row.slug)
  return { ok: true, message: "Промените са запазени." }
}

export async function uploadProfilePhoto(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const { user } = await getSessionProfile()
  if (!user) return { ok: false, message: "Нямате достъп до това табло." }
  const input = target(formData)
  if (!input) return { ok: false, message: "Невалиден профил." }
  const owned = await ownedPremium(input.kind, input.id, user.id)
  if ("error" in owned) return { ok: false, message: owned.error }
  const image = await readImage(formData, profilePhotoMaxBytes, "Снимката на профила трябва да е до 1 MB.")
  if ("error" in image) return { ok: false, message: image.error }

  const path = `${input.kind}/${input.id}/avatar.${image.ext}`
  const uploaded = await owned.admin.storage.from(bucket).upload(path, image.bytes, {
    contentType: image.file.type,
    upsert: true,
    cacheControl: "3600",
  })
  if (uploaded.error) return { ok: false, message: premiumDbMessage(uploaded.error, "Снимката не беше качена.") }

  const photoUrl = publicUrl(path)
  const error = input.kind === "doctor"
    ? (await owned.admin.from("doctors").update({ photo_url: photoUrl }).eq("id", input.id)).error
    : (await owned.admin.from("facilities").update({ photo_url: photoUrl }).eq("id", input.id)).error
  if (error) return { ok: false, message: premiumDbMessage(error, "Снимката не беше записана.") }
  refresh(input.kind, input.id, owned.row.slug)
  return { ok: true, message: "Снимката е обновена." }
}

export async function addGalleryPhoto(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const { user } = await getSessionProfile()
  if (!user) return { ok: false, message: "Нямате достъп до това табло." }
  const input = target(formData)
  if (!input) return { ok: false, message: "Невалиден профил." }
  const owned = await ownedPremium(input.kind, input.id, user.id)
  if ("error" in owned) return { ok: false, message: owned.error }
  const gallery = owned.row.gallery ?? []
  if (gallery.length >= galleryLimit) return { ok: false, message: "Галерията побира до 6 снимки." }
  const image = await readImage(formData, galleryPhotoMaxBytes, "Снимката за галерията трябва да е до 1,5 MB.")
  if ("error" in image) return { ok: false, message: image.error }

  const path = `${input.kind}/${input.id}/gallery/${crypto.randomUUID()}.${image.ext}`
  const uploaded = await owned.admin.storage.from(bucket).upload(path, image.bytes, {
    contentType: image.file.type,
    cacheControl: "3600",
  })
  if (uploaded.error) return { ok: false, message: premiumDbMessage(uploaded.error, "Снимката не беше качена.") }
  const nextGallery = [...gallery, publicUrl(path)]
  const error = input.kind === "doctor"
    ? (await owned.admin.from("doctors").update({ gallery: nextGallery }).eq("id", input.id)).error
    : (await owned.admin.from("facilities").update({ gallery: nextGallery }).eq("id", input.id)).error
  if (error) return { ok: false, message: premiumDbMessage(error, "Снимката не беше добавена.") }
  refresh(input.kind, input.id, owned.row.slug)
  return { ok: true, message: "Снимката е добавена в галерията." }
}

export async function removeGalleryPhoto(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  const { user } = await getSessionProfile()
  if (!user) return { ok: false, message: "Нямате достъп до това табло." }
  const input = target(formData)
  if (!input) return { ok: false, message: "Невалиден профил." }
  const owned = await ownedPremium(input.kind, input.id, user.id)
  if ("error" in owned) return { ok: false, message: owned.error }
  const url = String(formData.get("url") ?? "")
  const gallery = owned.row.gallery ?? []
  if (!gallery.includes(url)) return { ok: false, message: "Снимката не е в галерията." }

  const marker = `/storage/v1/object/public/${bucket}/`
  const index = url.indexOf(marker)
  if (index >= 0) {
    const objectPath = decodeURIComponent(url.slice(index + marker.length).split("?")[0] ?? "")
    if (objectPath.startsWith(`${input.kind}/${input.id}/`)) {
      await owned.admin.storage.from(bucket).remove([objectPath])
    }
  }
  const nextGallery = gallery.filter((item) => item !== url)
  const error = input.kind === "doctor"
    ? (await owned.admin.from("doctors").update({ gallery: nextGallery }).eq("id", input.id)).error
    : (await owned.admin.from("facilities").update({ gallery: nextGallery }).eq("id", input.id)).error
  if (error) return { ok: false, message: premiumDbMessage(error, "Снимката не беше премахната.") }
  refresh(input.kind, input.id, owned.row.slug)
  return { ok: true, message: "Снимката е премахната." }
}
