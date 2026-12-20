import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ArticleDocument, articlePageMetadata } from "@/components/articles/article-document"
import { DoctorProfile } from "@/components/doctors/doctor-profile"
import { FacilityProfile } from "@/components/facilities/facility-profile"
import { createPageMetadata } from "@/components/seo/page-meta"
import { editorHref } from "@/lib/account/claimed-profiles"
import { getSessionProfile } from "@/lib/auth/session"
import { cleanDisplayName } from "@/lib/content/display-name"
import { getSearchOptions } from "@/lib/content/catalog"
import { displayName, presentDoctor, presentFacility } from "@/lib/content/present"
import {
  getArticleBySlug,
  getDoctorBySlug,
  getDoctorsInCity,
  getFacilitiesInCity,
  getFacilityBySlug,
} from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

function normalizePublicSlug(slug: string) {
  try {
    return decodeURIComponent(slug).normalize("NFC")
  } catch {
    return slug.normalize("NFC")
  }
}

const resolvePublicSlug = cache(async (slug: string) => {
  const normalized = normalizePublicSlug(slug)
  let doctor: Awaited<ReturnType<typeof getDoctorBySlug>> = null
  let facility: Awaited<ReturnType<typeof getFacilityBySlug>> = null
  let article: Awaited<ReturnType<typeof getArticleBySlug>> = null

  try {
    doctor = await getDoctorBySlug(normalized)
  } catch {
    doctor = null
  }
  if (doctor) return { kind: "doctor" as const, doctor }

  try {
    facility = await getFacilityBySlug(normalized)
  } catch {
    facility = null
  }
  if (facility) return { kind: "facility" as const, facility }

  try {
    article = await getArticleBySlug(normalized)
  } catch {
    article = null
  }
  if (article) return { kind: "article" as const, article }
  return null
})

function plain(value: string | null | undefined) {
  return value?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() ?? ""
}

function descriptionFor(match: Exclude<NonNullable<Awaited<ReturnType<typeof resolvePublicSlug>>>, { kind: "article" }>) {
  if (match.kind === "doctor") {
    return (
      plain(match.doctor.meta_description).slice(0, 160) ||
      plain(match.doctor.short_description).slice(0, 160) ||
      plain(match.doctor.bio).slice(0, 160) ||
      displayName(match.doctor.title, match.doctor.full_name)
    )
  }

  return (
    plain(match.facility.meta_description).slice(0, 160) ||
    plain(match.facility.short_description).slice(0, 160) ||
    plain(match.facility.description).slice(0, 160) ||
    cleanDisplayName(match.facility.name)
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const slug = normalizePublicSlug((await params).slug)
  const match = await resolvePublicSlug(slug)

  if (!match) {
    return createPageMetadata({
      title: "Страницата не е намерена",
      description: "Профилът не е публикуван или адресът е променен.",
      path: `/${slug}`,
      index: false,
    })
  }

  if (match.kind === "article") return articlePageMetadata(match.article)

  const fallbackTitle =
    match.kind === "doctor"
      ? displayName(match.doctor.title, match.doctor.full_name)
      : cleanDisplayName(match.facility.name)
  const title = (match.kind === "doctor" ? plain(match.doctor.meta_title) : plain(match.facility.meta_title)) || fallbackTitle

  const image = match.kind === "doctor" ? match.doctor.photo_url : match.facility.photo_url

  return createPageMetadata({
    title,
    description: descriptionFor(match),
    path: `/${slug}`,
    image,
    type: match.kind === "doctor" ? "profile" : "website",
  })
}

export default async function PublicSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const slug = normalizePublicSlug((await params).slug)
  const match = await resolvePublicSlug(slug)
  if (!match) notFound()
  if (match.kind === "article") return <ArticleDocument article={match.article} />

  const { specialties, cities } = await getSearchOptions()
  const editHref = await ownerEditHref(
    match.kind === "doctor" ? match.doctor.claimed_by : match.facility.claimed_by,
    match.kind,
    match.kind === "doctor" ? match.doctor.id : match.facility.id,
    match.kind === "doctor" ? match.doctor.is_premium : match.facility.is_premium,
    match.kind === "doctor" ? match.doctor.subscription_status : match.facility.subscription_status,
  )

  if (match.kind === "doctor") {
    const city = match.doctor.cities[0]
    const related = match.doctor.is_premium || !city
      ? []
      : await safeQuery(() => getDoctorsInCity(city, match.doctor.id), [])

    return (
      <DoctorProfile
        doctor={match.doctor}
        specialties={specialties}
        cities={cities}
        related={related.map((doctor) => presentDoctor(doctor, specialties, cities))}
        editHref={editHref}
      />
    )
  }

  const city = match.facility.cities[0]
  const related = match.facility.is_premium || !city
    ? []
    : await safeQuery(() => getFacilitiesInCity(city, match.facility.id), [])

  return (
    <FacilityProfile
      facility={match.facility}
      specialties={specialties}
      cities={cities}
      related={related.map((facility) => presentFacility(facility, specialties, cities))}
      editHref={editHref}
    />
  )
}

async function ownerEditHref(
  claimedBy: string | null,
  kind: "doctor" | "facility",
  id: string,
  isPremium: boolean,
  subscriptionStatus: string | null,
) {
  if (!claimedBy) return undefined
  const { user } = await getSessionProfile()
  if (!user || user.id !== claimedBy) return undefined
  return editorHref(kind, id, isPremium, subscriptionStatus)
}
