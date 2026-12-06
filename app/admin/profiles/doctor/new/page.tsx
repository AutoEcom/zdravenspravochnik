import { redirect } from "next/navigation"

import { AdminProfileForm } from "@/app/admin/profiles/profile-form"
import { slugOptions } from "@/app/admin/profiles/query"
import { AccountShell } from "@/components/account/account-shell"
import { createPageMetadata } from "@/components/seo/page-meta"
import { getSessionProfile } from "@/lib/auth/session"
import { getCities, getSpecialties } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

export const metadata = createPageMetadata({
  title: "Нов лекар",
  description: "Създаване на профил на лекар.",
  path: "/admin/profiles/doctor/new",
  index: false,
})

export default async function NewDoctorPage() {
  const { user, profile } = await getSessionProfile()
  if (!user) redirect("/login?next=/admin/profiles/doctor/new")
  if (profile?.role !== "admin") redirect("/dashboard")

  const [cities, specialties] = await Promise.all([safeQuery(getCities, []), safeQuery(getSpecialties, [])])

  return (
    <AccountShell role="admin" eyebrow="Лекар" title="Нов лекар">
      <AdminProfileForm
        key="new-doctor"
        mode="create"
        kind="doctor"
        id=""
        slug=""
        source="site"
        isClaimed={false}
        claimedBy={null}
        title=""
        name=""
        shortDescription=""
        description=""
        phone=""
        email=""
        website=""
        photoUrl=""
        address=""
        cities={[]}
        specialties={[]}
        cityOptions={slugOptions(cities, [], "city")}
        specialtyOptions={slugOptions(specialties, [], "specialty")}
        acceptsNhif={false}
        acceptsChildren={false}
        onlineConsultation={false}
        featured={false}
        premium={false}
        hours={{}}
        status="published"
        facilityType="other"
      />
    </AccountShell>
  )
}
