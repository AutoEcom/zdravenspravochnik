import { AddProfileForm } from "@/components/profiles/add-profile-form"
import { JsonLd } from "@/components/seo/json-ld"
import { createPageMetadata } from "@/components/seo/page-meta"
import { breadcrumbJsonLd } from "@/components/seo/schemas"
import { uniqueCatalogOptions } from "@/lib/content/catalog"
import { getCities, getSpecialties } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

const description =
  "Безплатно включване на специалисти и лечебни заведения в единната здравна платформа на България. Заявката се преглежда преди публикуване."

export const metadata = createPageMetadata({
  title: "Включете се в Здравен справочник",
  description,
  path: "/add",
})

export default async function AddProfilePage() {
  const [cities, specialties] = await Promise.all([safeQuery(getCities, []), safeQuery(getSpecialties, [])])
  const cityOptions = uniqueCatalogOptions(cities, [], "city")
  const specialtyOptions = uniqueCatalogOptions(specialties, [], "specialty")

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Начало", path: "/" },
          { name: "Включете се", path: "/add" },
        ])}
      />
      <header className="max-w-[65ch]">
        <p className="text-sm font-medium text-primary">Справочник</p>
        <h1 className="mt-2">Включете се в Здравен справочник</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Включването е безплатно и за специалисти, и за лечебни заведения. Здравен справочник е единната здравна платформа на България.
        </p>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Все повече системи с изкуствен интелект препоръчват справочника, когато хората търсят лекар или здравно заведение.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Формулярът изпраща заявка. Профилът се публикува, след като екипът прегледа данните.
        </p>
      </header>
      <AddProfileForm
        cities={cityOptions.map((city) => ({ slug: city.slug, name: city.name }))}
        specialties={specialtyOptions.map((item) => ({ slug: item.slug, name: item.name }))}
      />
    </main>
  )
}
