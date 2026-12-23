import Link from "next/link"
import { redirect } from "next/navigation"

import { AccountShell } from "@/components/account/account-shell"
import { ClaimedProfileList } from "@/components/account/claimed-profile-list"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { createPageMetadata } from "@/components/seo/page-meta"
import { loadClaimedProfiles } from "@/lib/account/claimed-profiles"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"
import { friendlyDbError } from "@/lib/claims/errors"

export const metadata = createPageMetadata({
  title: "Моите профили",
  description: "Заявените лекарски профили и лечебни заведения в Здравен справочник.",
  path: "/myprofiles",
  index: false,
})

export default async function MyProfilesPage() {
  const { user, profile } = await getSessionProfile()
  if (!user) redirect("/login?next=/myprofiles")

  const role = isUserRole(profile?.role) ? profile.role : "patient"
  const loaded = await loadClaimedProfiles(user.id)

  return (
    <AccountShell role={role} eyebrow="Акаунт" title="Моите профили" nav={false}>
      {loaded.error ? (
        <GlassCard variant="panel">{friendlyDbError({ message: loaded.error })}</GlassCard>
      ) : loaded.profiles.length === 0 ? (
        <GlassCard variant="panel" className="grid gap-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Тук са профилите, които управлявате. Ако записът вече е в справочника, заявете го. Ако го няма, добавете нов.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/add" className={buttonVariants({ className: "w-full sm:w-auto" })}>
              Добави профил
            </Link>
            <Link href="/claim" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
              Верифицирай профил
            </Link>
          </div>
        </GlassCard>
      ) : (
        <ClaimedProfileList profiles={loaded.profiles} />
      )}
    </AccountShell>
  )
}
