import { cache } from "react"

import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

export type PublishedReview = {
  id: string
  rating: number
  comment: string | null
  created_at: string
  authorName: string
}

export type PublishedReviewSummary = {
  count: number
  average: number
  reviews: PublishedReview[]
}

const LIST_LIMIT = 12
const PAGE_SIZE = 1000
const FALLBACK_AUTHOR = "Потребител с Google акаунт"

function targetFilter(doctorId?: string, facilityId?: string) {
  if (doctorId) return { column: "doctor_id" as const, id: doctorId }
  if (facilityId) return { column: "facility_id" as const, id: facilityId }
  return null
}

function publicAuthorName(value: string | null | undefined) {
  const name = value?.trim() ?? ""
  if (!name || name.includes("@")) return FALLBACK_AUTHOR
  return name
}

async function loadPublishedRatings(column: "doctor_id" | "facility_id", id: string) {
  const supabase = await createClient()
  const ratings: number[] = []

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("reviews")
      .select("rating")
      .eq(column, id)
      .eq("status", "published")
      .range(from, from + PAGE_SIZE - 1)

    if (error || !data) break
    for (const row of data) ratings.push(Number(row.rating))
    if (data.length < PAGE_SIZE) break
  }

  return ratings
}

async function loadListedReviews(column: "doctor_id" | "facility_id", id: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, comment, created_at, author_id")
    .eq(column, id)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT)

  if (error || !data) return []
  return data
}

async function authorNames(authorIds: string[]) {
  const names = new Map<string, string>()
  if (authorIds.length === 0) return names

  try {
    const admin = createAdminClient()
    const { data, error } = await admin.from("profiles").select("id, full_name").in("id", authorIds)
    if (error || !data) return names
    for (const row of data) names.set(row.id, publicAuthorName(row.full_name))
  } catch {
    return names
  }

  return names
}

export const getPublishedReviewSummary = cache(
  async (doctorId?: string, facilityId?: string): Promise<PublishedReviewSummary> => {
    const target = targetFilter(doctorId, facilityId)
    if (!target) return { count: 0, average: 0, reviews: [] }

    const [ratings, listed] = await Promise.all([
      loadPublishedRatings(target.column, target.id),
      loadListedReviews(target.column, target.id),
    ])

    const count = ratings.length
    const average = count ? ratings.reduce((sum, rating) => sum + rating, 0) / count : 0
    const names = await authorNames([
      ...new Set(listed.map((review) => review.author_id).filter((id): id is string => Boolean(id))),
    ])

    return {
      count,
      average,
      reviews: listed.map((review) => ({
        id: review.id,
        rating: Number(review.rating),
        comment: review.comment,
        created_at: review.created_at,
        authorName: review.author_id ? (names.get(review.author_id) ?? FALLBACK_AUTHOR) : FALLBACK_AUTHOR,
      })),
    }
  }
)

export function publicRatingValue(average: number) {
  return Number(average.toFixed(1))
}
