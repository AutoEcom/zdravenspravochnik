import { unstable_cache } from "next/cache"
import { createClient as createPublicClient } from "@supabase/supabase-js"

import type { Database, Doctor } from "@/types/database"

import { PAGE_SIZE } from "@/lib/content/listing"
import { createClient } from "@/lib/supabase/server"

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createPublicClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

const cardColumns =
  "id, slug, full_name, title, specialties, cities, rating, review_count, view_count, short_description, accepts_nhif, accepts_children, online_consultation, is_premium, is_claimed"

export type DoctorCardRow = {
  id: string
  slug: string
  full_name: string
  title: string | null
  specialties: string[]
  cities: string[]
  rating: number
  review_count: number
  view_count: number
  short_description: string | null
  accepts_nhif: boolean
  accepts_children: boolean
  online_consultation: boolean
  is_premium: boolean
  is_claimed: boolean
}

export async function getDoctorBySlug(slug: string): Promise<Doctor | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("doctors")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

function slugs(values: string[] | undefined, fallback: string) {
  return [...new Set((values?.length ? values : [fallback]).map((value) => value.trim()).filter(Boolean))]
}

export async function getSpecialtyDoctorCities(specialty: string, aliases?: string[]) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("doctors")
    .select("cities")
    .eq("status", "published")
    .overlaps("specialties", slugs(aliases, specialty))

  if (error) throw error
  return (data ?? []).map((row) => row.cities ?? [])
}

function pageBounds(page: number) {
  const current = page > 0 ? Math.floor(page) : 1
  const from = (current - 1) * PAGE_SIZE
  return { from, to: from + PAGE_SIZE - 1 }
}

export async function getDoctorsBySpecialtyAndCity(
  specialty: string,
  city: string,
  specialtyAliases?: string[],
  cityAliases?: string[],
  page = 1,
): Promise<{ rows: DoctorCardRow[]; total: number }> {
  const supabase = await createClient()
  const bounds = pageBounds(page)
  const { data, error, count } = await supabase
    .from("doctors")
    .select(cardColumns, { count: "exact" })
    .eq("status", "published")
    .overlaps("specialties", slugs(specialtyAliases, specialty))
    .overlaps("cities", slugs(cityAliases, city))
    .order("is_premium", { ascending: false })
    .order("rating", { ascending: false })
    .order("id", { ascending: true })
    .range(bounds.from, bounds.to)

  if (error) throw error
  return { rows: data ?? [], total: count ?? 0 }
}

export async function getDoctorsBySpecialty(
  specialty: string,
  aliases?: string[],
  page = 1,
): Promise<{ rows: DoctorCardRow[]; total: number }> {
  const supabase = await createClient()
  const bounds = pageBounds(page)
  const { data, error, count } = await supabase
    .from("doctors")
    .select(cardColumns, { count: "exact" })
    .eq("status", "published")
    .overlaps("specialties", slugs(aliases, specialty))
    .order("is_premium", { ascending: false })
    .order("rating", { ascending: false })
    .order("id", { ascending: true })
    .range(bounds.from, bounds.to)

  if (error) throw error
  return { rows: data ?? [], total: count ?? 0 }
}

export async function getDoctorsInCity(
  city: string,
  excludeId?: string,
  limit = 3
): Promise<Doctor[]> {
  const supabase = await createClient()
  let query = supabase
    .from("doctors")
    .select("*")
    .eq("status", "published")
    .contains("cities", [city])
    .order("rating", { ascending: false })
    .limit(limit)

  if (excludeId) query = query.neq("id", excludeId)

  const { data, error } = await query
  if (error) {
    throw error
  }

  return data ?? []
}

const loadFeaturedDoctors = unstable_cache(
  async (limit: number): Promise<Doctor[]> => {
    const supabase = publicClient()
    if (!supabase) return []

    const preferred = await supabase
      .from("doctors")
      .select("*")
      .eq("status", "published")
      .or("is_claimed.eq.true,is_featured.eq.true")
      .order("is_claimed", { ascending: false })
      .order("is_featured", { ascending: false })
      .order("is_premium", { ascending: false })
      .order("full_name", { ascending: true })
      .limit(limit)

    if (preferred.error) throw preferred.error
    if ((preferred.data ?? []).length > 0) return preferred.data ?? []

    const fallback = await supabase
      .from("doctors")
      .select("*")
      .eq("status", "published")
      .not("phone", "is", null)
      .neq("phone", "")
      .order("is_premium", { ascending: false })
      .order("full_name", { ascending: true })
      .limit(limit)

    if (fallback.error) throw fallback.error
    return (fallback.data ?? []).filter((row) => row.phone?.trim())
  },
  ["featured-doctors"],
  { revalidate: 3600 },
)

export async function getFeaturedDoctors(limit = 12): Promise<Doctor[]> {
  try {
    return await loadFeaturedDoctors(limit)
  } catch {
    return []
  }
}
