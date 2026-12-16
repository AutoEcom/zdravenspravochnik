import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CityPills } from "@/components/category/city-pills"
import { DoctorCard } from "@/components/doctors/doctor-card"
import { createPageMetadata } from "@/components/seo/page-meta"
import { ListingPagination } from "@/components/search/listing-pagination"
import { GlassCard } from "@/components/ui/glass-card"
import { findCatalogOption, getSearchOptions, optionAliases } from "@/lib/content/catalog"
import { formatCount, parsePage, withPage } from "@/lib/content/listing"
import { catalogName } from "@/lib/content/placeholders"
import { presentDoctor } from "@/lib/content/present"
import { specialtyCityPills } from "@/lib/content/specialty-cities"
import { getDoctorsBySpecialty, getSpecialtyDoctorCities } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

type SpecialtyPageProps = {
  params: Promise<{ specialty: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({ params, searchParams }: SpecialtyPageProps): Promise<Metadata> {
  const { specialty } = await params
  const page = parsePage((await searchParams).page)
  const { specialties } = await getSearchOptions()
  if (!findCatalogOption(specialties, specialty)) notFound()
  const name = catalogName(specialties, specialty)
  const path = `/category/specialisti/${specialty}`

  return createPageMetadata({
    title: page > 1 ? `${name} – специалисти — страница ${page}` : `${name} – специалисти`,
    description: `Лекари по ${name.toLowerCase()} в България. Прегледайте профили, градове и контакти.`,
    path: page > 1 ? withPage(path, {}, page) : path,
    index: page === 1,
  })
}

export default async function SpecialtyListingPage({ params, searchParams }: SpecialtyPageProps) {
  const { specialty } = await params
  const page = parsePage((await searchParams).page)
  const { specialties, cities } = await getSearchOptions()
  if (!findCatalogOption(specialties, specialty)) notFound()
  const name = catalogName(specialties, specialty)
  const aliases = optionAliases(specialties, specialty)
  const [result, doctorCities] = await Promise.all([
    safeQuery(() => getDoctorsBySpecialty(specialty, aliases, page), { rows: [], total: 0 }),
    safeQuery(() => getSpecialtyDoctorCities(specialty, aliases), []),
  ])
  const doctors = result.rows
  const pills = specialtyCityPills(doctorCities, cities)

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:py-16">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-primary">Специалисти</p>
        <h1 className="mt-3">{name}</h1>
        <p className="mt-4 text-muted-foreground">
          {result.total > 0
            ? "Публикувани профили за тази специалност. Ограничете ги по град, ако търсите наблизо."
            : "Списъкът ще се напълни с публикувани профили. Дотогава може да ограничите търсенето по град."}
        </p>
        {result.total > 0 ? (
          <p className="mt-2 text-sm font-medium">
            Намерени <span className="tabular-nums">{formatCount(result.total)}</span> специалисти
          </p>
        ) : null}
      </div>
      <CityPills specialty={specialty} cities={pills} />
      {doctors.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-3">
          {doctors.map((doctor) => (
            <li key={doctor.id}>
              <DoctorCard doctor={presentDoctor(doctor, specialties, cities)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          {result.total > 0 ? "Няма профили на тази страница." : "Все още няма публикувани профили за тази специалност."}
        </p>
      )}
      <ListingPagination page={page} total={result.total} path={`/category/specialisti/${specialty}`} params={{}} />
      <GlassCard>
        <h2>Търсене</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Отворете търсачката, ако искате да комбинирате специалност, град и име.
        </p>
        <Link
          href={`/search?specialty=${specialty}`}
          className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
        >
          Търси {name}
        </Link>
      </GlassCard>
    </main>
  )
}
