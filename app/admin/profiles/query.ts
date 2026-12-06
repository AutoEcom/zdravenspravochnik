import { uniqueCatalogOptions } from "@/lib/content/catalog"
import { PAGE_SIZE } from "@/lib/content/listing"
import { createAdminClient } from "@/lib/supabase/admin"
import { cleanSearchText } from "@/lib/supabase/queries/search"
import type { PublishStatus } from "@/types/database"

export type ProfileKind = "all" | "doctor" | "facility"

export type AdminProfileHit = {
  id: string
  kind: "doctor" | "facility"
  title: string | null
  name: string
  slug: string
  cities: string[]
  status: PublishStatus
  source: string | null
}

type DoctorListRow = {
  id: string
  slug: string
  full_name: string
  title: string | null
  cities: string[] | null
  status: PublishStatus
  source: string | null
}

type FacilityListRow = {
  id: string
  slug: string
  name: string
  cities: string[] | null
  status: PublishStatus
  source: string | null
}

function quoteLike(value: string) {
  return `"*${value.replace(/"/g, "")}*"`
}

export function parseProfileKind(value: string | undefined): ProfileKind {
  if (value === "doctor" || value === "facility") return value
  return "all"
}

export function matchingCitySlugs(cities: { name: string; slug: string }[], query: string) {
  const needle = query.toLocaleLowerCase("bg")
  if (needle.length < 2) return []
  return cities
    .filter((city) => {
      const name = city.name.toLocaleLowerCase("bg")
      const slug = city.slug.toLocaleLowerCase("bg")
      return name.includes(needle) || slug.includes(needle)
    })
    .sort((left, right) => {
      const leftExact = left.name.toLocaleLowerCase("bg") === needle || left.slug.toLocaleLowerCase("bg") === needle
      const rightExact = right.name.toLocaleLowerCase("bg") === needle || right.slug.toLocaleLowerCase("bg") === needle
      return Number(rightExact) - Number(leftExact)
    })
    .slice(0, 30)
    .map((city) => city.slug)
}

function orFilter(query: string, columns: string[], citySlugs: string[]) {
  const parts: string[] = []
  if (query) {
    const like = quoteLike(query)
    for (const column of columns) parts.push(`${column}.ilike.${like}`)
  }
  const slugs = citySlugs.map((slug) => slug.trim()).filter((slug) => slug && !/[,{}()"\\]/.test(slug))
  if (slugs.length > 0) parts.push(`cities.ov.{${slugs.join(",")}}`)
  return parts.join(",")
}

function asCities(value: string[] | null) {
  return Array.isArray(value) ? value.filter(Boolean) : []
}

export type ProfileSlugOption = {
  slug: string
  name: string
  aliases: string[]
}

export function slugOptions(
  rows: { name: string; slug: string }[],
  current: string[],
  mode: "city" | "specialty",
): ProfileSlugOption[] {
  return uniqueCatalogOptions(rows, current, mode).map((option) => ({
    slug: option.slug,
    name: option.name,
    aliases: option.aliases,
  }))
}

export function checkedSlugValues(
  options: readonly ProfileSlugOption[],
  requested: readonly string[],
  current: readonly string[],
) {
  const wanted = new Set(requested.map((slug) => slug.trim().toLocaleLowerCase("bg")).filter(Boolean))
  const kept: string[] = []
  const seen = new Set<string>()
  const add = (slug: string) => {
    const trimmed = slug.trim()
    const key = trimmed.toLocaleLowerCase("bg")
    if (!key || seen.has(key) || kept.length >= 40) return
    seen.add(key)
    kept.push(trimmed)
  }

  for (const option of options) {
    const keys = new Set([option.slug, ...option.aliases].map((slug) => slug.trim().toLocaleLowerCase("bg")))
    if (![...keys].some((key) => wanted.has(key))) continue
    const owned = current.filter((slug) => keys.has(slug.trim().toLocaleLowerCase("bg")))
    if (owned.length > 0) owned.forEach(add)
    else add(option.slug)
  }
  return kept
}

export async function listAdminProfiles(input: {
  query: string
  kind: ProfileKind
  page: number
  citySlugs: string[]
}): Promise<{ rows: AdminProfileHit[]; total: number } | { error: string }> {
  const admin = createAdminClient()
  const query = cleanSearchText(input.query)
  const from = (input.page - 1) * PAGE_SIZE
  const doctorFilter = orFilter(query, ["full_name", "title", "slug"], input.citySlugs)
  const facilityFilter = orFilter(query, ["name", "slug"], input.citySlugs)

  if (input.kind === "doctor") {
    const listed = await listDoctors(admin, doctorFilter, from, from + PAGE_SIZE - 1, true)
    if ("error" in listed) return listed
    return { rows: listed.rows, total: listed.total }
  }
  if (input.kind === "facility") {
    const listed = await listFacilities(admin, facilityFilter, from, from + PAGE_SIZE - 1, true)
    if ("error" in listed) return listed
    return { rows: listed.rows, total: listed.total }
  }

  const [doctorCount, facilityCount] = await Promise.all([
    countDoctors(admin, doctorFilter),
    countFacilities(admin, facilityFilter),
  ])
  if ("error" in doctorCount) return doctorCount
  if ("error" in facilityCount) return facilityCount

  const total = doctorCount.total + facilityCount.total
  if (from >= total) return { rows: [], total }

  if (from >= doctorCount.total) {
    const facilityFrom = from - doctorCount.total
    const facilities = await listFacilities(admin, facilityFilter, facilityFrom, facilityFrom + PAGE_SIZE - 1, false)
    if ("error" in facilities) return facilities
    return { rows: facilities.rows, total }
  }

  const doctorTake = Math.min(PAGE_SIZE, doctorCount.total - from)
  const doctors = await listDoctors(admin, doctorFilter, from, from + doctorTake - 1, false)
  if ("error" in doctors) return doctors
  const remain = PAGE_SIZE - doctors.rows.length
  if (remain <= 0) return { rows: doctors.rows, total }

  const facilities = await listFacilities(admin, facilityFilter, 0, remain - 1, false)
  if ("error" in facilities) return facilities
  return { rows: [...doctors.rows, ...facilities.rows], total }
}

function doctorQuery(admin: ReturnType<typeof createAdminClient>, filter: string) {
  let request = admin.from("doctors").select("id, slug, full_name, title, cities, status, source", { count: "exact" })
  if (filter) request = request.or(filter)
  return request.order("created_at", { ascending: false }).order("id", { ascending: false })
}

function facilityQuery(admin: ReturnType<typeof createAdminClient>, filter: string) {
  let request = admin.from("facilities").select("id, slug, name, cities, status, source", { count: "exact" })
  if (filter) request = request.or(filter)
  return request.order("created_at", { ascending: false }).order("id", { ascending: false })
}

async function countDoctors(
  admin: ReturnType<typeof createAdminClient>,
  filter: string,
): Promise<{ total: number } | { error: string }> {
  let request = admin.from("doctors").select("id", { count: "exact", head: true })
  if (filter) request = request.or(filter)
  const { count, error } = await request
  if (error) return { error: "Списъкът с лекари не се зареди." }
  return { total: count ?? 0 }
}

async function countFacilities(
  admin: ReturnType<typeof createAdminClient>,
  filter: string,
): Promise<{ total: number } | { error: string }> {
  let request = admin.from("facilities").select("id", { count: "exact", head: true })
  if (filter) request = request.or(filter)
  const { count, error } = await request
  if (error) return { error: "Списъкът със заведения не се зареди." }
  return { total: count ?? 0 }
}

async function listDoctors(
  admin: ReturnType<typeof createAdminClient>,
  filter: string,
  from: number,
  to: number,
  withTotal: boolean,
) {
  const { data, error, count } = await doctorQuery(admin, filter).range(from, to)
  if (error) return { error: "Списъкът с лекари не се зареди." }
  const rows = ((data ?? []) as DoctorListRow[]).map((row) => ({
    id: row.id,
    kind: "doctor" as const,
    title: row.title,
    name: row.full_name,
    slug: row.slug,
    cities: asCities(row.cities),
    status: row.status,
    source: row.source,
  }))
  return { rows, total: withTotal ? count ?? rows.length : rows.length }
}

async function listFacilities(
  admin: ReturnType<typeof createAdminClient>,
  filter: string,
  from: number,
  to: number,
  withTotal: boolean,
) {
  const { data, error, count } = await facilityQuery(admin, filter).range(from, to)
  if (error) return { error: "Списъкът със заведения не се зареди." }
  const rows = ((data ?? []) as FacilityListRow[]).map((row) => ({
    id: row.id,
    kind: "facility" as const,
    title: null,
    name: row.name,
    slug: row.slug,
    cities: asCities(row.cities),
    status: row.status,
    source: row.source,
  }))
  return { rows, total: withTotal ? count ?? rows.length : rows.length }
}
