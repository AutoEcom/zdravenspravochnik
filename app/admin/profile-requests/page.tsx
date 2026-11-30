import Link from "next/link"
import { redirect } from "next/navigation"

import { ProfileRequestQueue } from "@/app/admin/profile-requests/queue"
import { AccountShell } from "@/components/account/account-shell"
import { createPageMetadata } from "@/components/seo/page-meta"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { getSessionProfile } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import { getCities, getSpecialties } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"
import type { FacilityType } from "@/types/database"

export const metadata = createPageMetadata({
  title: "Заявки за профил",
  description: "Чакащи заявки за включване в справочника.",
  path: "/admin/profile-requests",
  index: false,
})

const facilityLabels: Record<FacilityType, string> = {
  hospital: "Болница",
  clinic: "Медицински център",
  practice: "Практика",
  laboratory: "Лаборатория",
  pharmacy: "Аптека",
  other: "Лечебно заведение",
}

export default async function ProfileRequestsPage() {
  const { user, profile } = await getSessionProfile()
  if (!user) redirect("/login?next=/admin/profile-requests")
  if (profile?.role !== "admin") redirect("/dashboard")

  const admin = createAdminClient()
  const [listed, cities, specialties] = await Promise.all([
    admin.from("profile_requests").select("*").eq("status", "pending").order("created_at", { ascending: false }),
    safeQuery(getCities, []),
    safeQuery(getSpecialties, []),
  ])
  const cityName = new Map(cities.map((city) => [city.slug, city.name]))
  const specialtyName = new Map(specialties.map((item) => [item.slug, item.name]))

  return (
    <AccountShell role="admin" eyebrow="Администрация" title="Заявки за включване">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Link href="/admin/profiles/doctor/new" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
          Нов лекар
        </Link>
        <Link href="/admin/profiles/facility/new" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
          Ново заведение
        </Link>
      </div>
      {listed.error ? (
        <GlassCard variant="panel">Списъкът не се зареди. Пуснете supabase/migrations/013_profile_requests.sql в SQL Editor.</GlassCard>
      ) : (
        <ProfileRequestQueue
          items={(listed.data ?? []).map((item) => ({
            id: item.id,
            kind: item.kind,
            name: item.name,
            city: cityName.get(item.city_slug) ?? item.city_slug,
            detail:
              item.kind === "doctor"
                ? specialtyName.get(item.specialty_slug ?? "") ?? item.specialty_slug ?? ""
                : item.facility_type
                  ? facilityLabels[item.facility_type]
                  : "",
            phone: item.phone,
            email: item.email,
            address: item.address ?? "",
            website: item.website ?? "",
            description: item.description ?? "",
            flags: [item.accepts_nhif ? "НЗОК" : null, item.accepts_children ? "Деца" : null, item.online_consultation ? "Онлайн" : null]
              .filter(Boolean)
              .join(" · "),
            createdAt: item.created_at,
          }))}
        />
      )}
    </AccountShell>
  )
}
