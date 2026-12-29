import Image from "next/image"
import Link from "next/link"
import { Star } from "lucide-react"

import { AdSlot } from "@/components/articles/ad-slot"
import { AdsMarker } from "@/components/ads/adsense-script"
import { FacilityCard, type FacilitySummary } from "@/components/facilities/facility-card"
import { OpeningHours, openingHourRows } from "@/components/profiles/opening-hours"
import { PlaceCard } from "@/components/profiles/place-card"
import { ProfileAside } from "@/components/profiles/profile-aside"
import { ProfileActions } from "@/components/profiles/profile-actions"
import { hasProfileText, ProfileDescription } from "@/components/profiles/rich-text"
import { OwnerEditLink } from "@/components/profiles/owner-edit-link"
import { PremiumBadge, premiumSurfaceClass } from "@/components/profiles/premium-badge"
import { ProfileGallery } from "@/components/profiles/profile-gallery"
import { ProfileServices } from "@/components/profiles/profile-services"
import { VerifiedBadge } from "@/components/profiles/verified-badge"
import { ProfileFaq } from "@/components/profiles/profile-faq"
import { ProfileReviews } from "@/components/profiles/profile-reviews"
import { ViewCount } from "@/components/profiles/view-count"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd, faqPageJsonLd, medicalClinicJsonLd } from "@/components/seo/schemas"
import { Badge } from "@/components/ui/badge"
import { GlassCard } from "@/components/ui/glass-card"
import { cleanDisplayName } from "@/lib/content/display-name"
import { facilityTypeLabel, namesFor, reviewLabel, type NamedSlug } from "@/lib/content/present"
import { absoluteUrl } from "@/lib/site"
import type { Facility } from "@/types/database"

function initials(name: string) {
  return name
    .replace(/[„“"]/g, "")
    .split(" ")
    .filter((part) => part.length > 2)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

export function FacilityProfile({
  facility,
  specialties,
  cities,
  related,
  editHref,
}: {
  facility: Facility
  specialties: readonly NamedSlug[]
  cities: readonly NamedSlug[]
  related: FacilitySummary[]
  editHref?: string
}) {
  const name = cleanDisplayName(facility.name)
  const phone = facility.phone?.trim() ?? ""
  const email = facility.email?.trim() ?? ""
  const website = facility.website?.trim() ?? ""
  const address = facility.address?.trim() ?? ""
  const hasHours = openingHourRows(facility.working_hours).length > 0
  const specialtyNames = namesFor(facility.specialties, specialties)
  const cityNames = namesFor(facility.cities, cities)
  const locality = facility.cities[0] ? cities.find((city) => city.slug === facility.cities[0])?.name : undefined
  const hideRating = facility.slug === "ilkan-seidov-obshtopraktikuvasht-lekar-po-dentalna-meditsina-sofia"
  const kind = facilityTypeLabel(facility.facility_type, name)
  const faqs = facilityFaqs(facility, name, specialtyNames, locality, kind)
  const crumbs = [
    { name: "Начало", path: "/" },
    { name: "Здравни заведения", path: "/zavedenia" },
    { name, path: `/${facility.slug}` },
  ]

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 pb-48 sm:py-14 md:pb-16 lg:max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <AdsMarker allow={!facility.is_premium} />
      <JsonLd
        data={[
          medicalClinicJsonLd(hideRating ? { ...facility, review_count: 0 } : facility, {
            specialties: specialtyNames,
            locality,
          }),
          breadcrumbJsonLd(crumbs),
          faqPageJsonLd(faqs),
        ]}
      />

      <div className="flex min-w-0 flex-col gap-6 lg:col-start-1">
      <GlassCard
        variant="strong"
        className={`flex flex-col gap-5 sm:flex-row sm:items-start ${facility.is_premium ? premiumSurfaceClass : ""}`}
      >
        {facility.photo_url ? (
          <Image
            src={facility.photo_url}
            alt={name}
            width={96}
            height={96}
            unoptimized
            className="size-20 rounded-2xl object-cover sm:size-24"
          />
        ) : (
          <div className="flex size-20 items-center justify-center rounded-2xl bg-primary text-2xl font-semibold text-primary-foreground sm:size-24">
            {initials(name) || "ЗС"}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{hideRating ? "специалист" : kind}</Badge>
            {facility.is_claimed ? <VerifiedBadge /> : null}
            {facility.is_premium ? <PremiumBadge /> : null}
            {facility.accepts_nhif ? <Badge>НЗОК</Badge> : null}
            {facility.accepts_children ? <Badge variant="success">Деца</Badge> : null}
            {facility.online_consultation ? <Badge variant="outline">Онлайн</Badge> : null}
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="min-w-0 flex-1">{name}</h1>
            {editHref ? <OwnerEditLink href={editHref} /> : null}
          </div>
          <p className="text-muted-foreground">{cityNames.join(", ") || "България"}</p>
          <ViewCount type="facility" id={facility.id} count={facility.view_count ?? 0} />
          {!hideRating && facility.review_count > 0 ? (
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <Star className="size-4 fill-warning text-warning" />
              {facility.rating.toFixed(1)}
              <span className="font-normal text-muted-foreground">· {reviewLabel(facility.review_count)}</span>
            </p>
          ) : null}
          {facility.short_description?.trim() ? (
            <p className="max-w-2xl leading-relaxed">{facility.short_description.trim()}</p>
          ) : null}
        </div>
      </GlassCard>

      <ProfileActions
        phone={phone || null}
        email={email || null}
        website={website || null}
        shareTitle={name}
        shareUrl={absoluteUrl(`/${facility.slug}`)}
        claimHref={`/claim?${new URLSearchParams({ type: "facility", slug: facility.slug }).toString()}`}
        claimed={facility.is_claimed}
      />

      {hasProfileText(facility.description) ? (
        <GlassCard className="flex flex-col gap-3">
          <h2>За заведението</h2>
          <ProfileDescription html={facility.description ?? ""} />
        </GlassCard>
      ) : null}

      <ProfileServices services={facility.services} />
      <ProfileGallery title="Галерия" urls={facility.gallery} />

      {facility.is_premium ? null : <AdSlot slot="profile-in-content" />}

      {hasHours || address ? (
        <div className={hasHours && address ? "grid gap-6 lg:grid-cols-2" : "grid gap-6"}>
          {hasHours ? <OpeningHours hours={facility.working_hours} /> : null}
          {address ? <PlaceCard address={address} /> : null}
        </div>
      ) : null}

      {facility.specialties.length > 0 ? (
        <GlassCard>
          <h2>Специалности</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {facility.specialties.map((slug, index) => (
              <li key={slug}>
                <Link
                  href={`/category/specialisti/${slug}`}
                  className="inline-flex h-10 items-center rounded-full border border-primary/15 bg-white/70 px-4 text-sm transition-colors duration-200 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {specialtyNames[index] ?? slug}
                </Link>
              </li>
            ))}
          </ul>
        </GlassCard>
      ) : null}

      {phone || email || website ? (
        <GlassCard className="grid gap-2 text-sm">
          <h2>Контакт</h2>
          {phone ? <p><a className="text-primary hover:underline" href={`tel:${phone}`}>{phone}</a></p> : null}
          {email ? <p><a className="text-primary hover:underline" href={`mailto:${email}`}>{email}</a></p> : null}
          {website ? (
            <p>
              <a className="text-primary hover:underline" href={website} target="_blank" rel="nofollow noopener noreferrer">
                {website.replace(/^https?:\/\//, "")}
              </a>
            </p>
          ) : null}
        </GlassCard>
      ) : null}

      <ProfileReviews
        facilityId={facility.id}
        slug={facility.slug}
        rating={facility.rating}
        reviewCount={facility.review_count}
        viewCount={facility.view_count}
        hideRating={hideRating}
      />

      {!facility.is_premium && related.length > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby="related-facilities">
          <h2 id="related-facilities">Други заведения в {locality ?? "града"}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.slug ?? item.name}>
                <FacilityCard facility={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ProfileFaq items={faqs} />
      </div>

      <aside className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:self-start">
        <ProfileAside ads={!facility.is_premium} showJoin={!facility.is_premium && !facility.is_claimed} />
      </aside>
    </main>
  )
}

function facilityFaqs(
  facility: Facility,
  name: string,
  specialtyNames: string[],
  locality: string | undefined,
  kind: string
) {
  const place = locality ?? "България"
  const specs = specialtyNames.filter(Boolean).join(", ")
  const contact = [
    facility.phone?.trim() ? `обадете се на ${facility.phone.trim()}` : null,
    facility.email?.trim() ? `пишете на ${facility.email.trim()}` : null,
  ].filter(Boolean)

  return [
    {
      question: `Как да запиша час в ${name}?`,
      answer: contact.length
        ? `За час ${contact.join(" или ")}. Регистратурата потвърждава часа и нужните документи.`
        : "Контактът на регистратурата е посочен в профила, когато е публикуван.",
    },
    {
      question: "Приемат ли се направления по НЗОК?",
      answer: facility.accepts_nhif
        ? "Да. Заведението приема направления по НЗОК. Носете направлението и документ за самоличност."
        : "В профила няма отметка за прием по НЗОК. Уточнете плащането при записване.",
    },
    {
      question: "Подходящо ли е за деца?",
      answer: facility.accepts_children
        ? "Да. Профилът е отбелязан, че приема деца."
        : "Профилът не е отбелязан за деца. Попитайте регистратурата преди записване.",
    },
    {
      question: `Какви специалисти има в ${kind.toLowerCase()}?`,
      answer: specs
        ? `Публикуваните направления са: ${specs}.`
        : "Списъкът със специалности се допълва с публикуването на кабинетите.",
    },
    {
      question: `Къде се намира в ${place}?`,
      answer: facility.address?.trim()
        ? `Адресът е ${facility.address.trim()}.`
        : `Заведението е в ${place}. Точният адрес се потвърждава при записване.`,
    },
  ]
}
