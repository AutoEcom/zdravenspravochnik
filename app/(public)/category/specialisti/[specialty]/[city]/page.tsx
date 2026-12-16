import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CityPills } from "@/components/category/city-pills"
import { DoctorCard } from "@/components/doctors/doctor-card"
import { createPageMetadata } from "@/components/seo/page-meta"
import { ListingPagination } from "@/components/search/listing-pagination"
import { findCatalogOption, getSearchOptions, optionAliases } from "@/lib/content/catalog"
import { formatCount, parsePage, withPage } from "@/lib/content/listing"
import { catalogName } from "@/lib/content/placeholders"
import { presentDoctor } from "@/lib/content/present"
import { specialtyCityPills } from "@/lib/content/specialty-cities"
import { getDoctorsBySpecialtyAndCity, getSpecialtyDoctorCities } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

type SpecialtyCityPageProps = {
  params: Promise<{ specialty: string; city: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({
  params,
  searchParams,
}: SpecialtyCityPageProps): Promise<Metadata> {
  const { specialty, city } = await params
  const page = parsePage((await searchParams).page)
  const { specialties, cities } = await getSearchOptions()
  if (!findCatalogOption(specialties, specialty) || !findCatalogOption(cities, city)) notFound()
  const specialtyName = catalogName(specialties, specialty)
  const cityName = catalogName(cities, city)
  const path = `/category/specialisti/${specialty}/${city}`

  return createPageMetadata({
    title: page > 1 ? `${specialtyName} в ${cityName} — страница ${page}` : `${specialtyName} в ${cityName}`,
    description: `Лекари по ${specialtyName.toLowerCase()} в ${cityName}. Профили и контакти от Здравен справочник.`,
    path: page > 1 ? withPage(path, {}, page) : path,
    index: page === 1,
  })
}

export default async function SpecialtyCityListingPage({ params, searchParams }: SpecialtyCityPageProps) {
  const { specialty, city } = await params
  const page = parsePage((await searchParams).page)
  const { specialties, cities } = await getSearchOptions()
  if (!findCatalogOption(specialties, specialty) || !findCatalogOption(cities, city)) notFound()
  const specialtyName = catalogName(specialties, specialty)
  const cityName = catalogName(cities, city)
  const specialtyKeys = optionAliases(specialties, specialty)
  const cityKeys = optionAliases(cities, city)
  const [result, doctorCities] = await Promise.all([
    safeQuery(() => getDoctorsBySpecialtyAndCity(specialty, city, specialtyKeys, cityKeys, page), { rows: [], total: 0 }),
    safeQuery(() => getSpecialtyDoctorCities(specialty, specialtyKeys), []),
  ])
  const doctors = result.rows
  const pills = specialtyCityPills(doctorCities, cities)

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:py-16">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-primary">
          <Link href={`/category/specialisti/${specialty}`} className="hover:underline">
            {specialtyName}
          </Link>
        </p>
        <h1 className="mt-3">
          {specialtyName} в {cityName}
        </h1>
        <p className="mt-4 text-muted-foreground">
          Публикувани специалисти за тази комбинация от специалност и град.
        </p>
        {result.total > 0 ? (
          <p className="mt-2 text-sm font-medium">
            Намерени <span className="tabular-nums">{formatCount(result.total)}</span> специалисти
          </p>
        ) : null}
      </div>
      <CityPills specialty={specialty} cities={pills} active={city} />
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
          {result.total > 0
            ? "Няма профили на тази страница."
            : "Все още няма публикувани профили за тази специалност и град."}
        </p>
      )}
      <ListingPagination
        page={page}
        total={result.total}
        path={`/category/specialisti/${specialty}/${city}`}
        params={{}}
      />
    </main>
  )
}
