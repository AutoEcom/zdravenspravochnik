import { BadgeCheck, ClipboardCheck, Eye, Search, ShieldCheck } from "lucide-react"

import { ArticleBreadcrumb } from "@/components/articles/article-breadcrumb"
import { AddProfileForm } from "@/components/profiles/add-profile-form"
import { JsonLd } from "@/components/seo/json-ld"
import { createPageMetadata } from "@/components/seo/page-meta"
import { breadcrumbJsonLd } from "@/components/seo/schemas"
import { GlassCard } from "@/components/ui/glass-card"
import { uniqueCatalogOptions } from "@/lib/content/catalog"
import { formatCount } from "@/lib/content/listing"
import { getCities, getPublishedCounts, getSpecialties } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

const description =
  "Безплатно включване на медицински специалисти и лечебни заведения в Здравен справочник. Заявката се преглежда преди публикуване."

export const metadata = createPageMetadata({
  title: "Включете се в Здравен справочник",
  description,
  path: "/add",
})

const benefits = [
  { icon: Eye, text: "По-висока видимост пред пациенти, търсещи лекар" },
  { icon: Search, text: "Присъствие при търсене в Google и AI системи" },
  { icon: ClipboardCheck, text: "Преглед от екипа преди публикация" },
  { icon: ShieldCheck, text: "Пълен контрол над данните след заявяване" },
]

export default async function AddProfilePage() {
  const [cities, specialties, counts] = await Promise.all([
    safeQuery(getCities, []),
    safeQuery(getSpecialties, []),
    safeQuery(getPublishedCounts, { doctors: 0, facilities: 0 }),
  ])
  const cityOptions = uniqueCatalogOptions(cities, [], "city")
  const specialtyOptions = uniqueCatalogOptions(specialties, [], "specialty")
  const catalogTotal = counts.doctors + counts.facilities
  const socialProof =
    catalogTotal > 0
      ? `${formatCount(catalogTotal)} лекари, зъболекари и клиники вече са тук`
      : "Над 9 700 лекари, зъболекари и клиники вече са тук"

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Начало", path: "/" },
          { name: "Добави профил", path: "/add" },
        ])}
      />
      <ArticleBreadcrumb
        items={[
          { name: "Начало", href: "/" },
          { name: "Добави профил" },
        ]}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
        <div className="flex flex-col gap-5">
          <header>
            <h1>Включете се в Здравен справочник</h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Включването е безплатно за медицински специалисти и лечебни заведения. Здравен справочник е единната здравна
              платформа за България.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Формулярът изпраща заявка. Профилът се публикува след преглед от екипа.
            </p>
          </header>

          <GlassCard variant="panel" className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BadgeCheck className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium tracking-wide text-primary uppercase">В справочника</p>
              <p className="mt-1 font-medium leading-relaxed">{socialProof}</p>
            </div>
          </GlassCard>

          <ul className="grid grid-cols-2 gap-3">
            {benefits.map((benefit) => (
              <li key={benefit.text}>
                <GlassCard className="flex h-full flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-4">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <benefit.icon className="size-4" aria-hidden />
                  </span>
                  <p className="text-sm leading-relaxed">{benefit.text}</p>
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>

        <AddProfileForm
          cities={cityOptions.map((city) => ({ slug: city.slug, name: city.name }))}
          specialties={specialtyOptions.map((item) => ({ slug: item.slug, name: item.name }))}
        />
      </div>
    </main>
  )
}
