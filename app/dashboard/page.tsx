import Link from "next/link"
import { redirect } from "next/navigation"

import { AccountShell } from "@/components/account/account-shell"
import { PremiumBadge } from "@/components/profiles/premium-badge"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { createPageMetadata } from "@/components/seo/page-meta"
import { loadClaimedProfiles } from "@/lib/account/claimed-profiles"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"
import { friendlyDbError } from "@/lib/claims/errors"
import { premiumDashboardOpen } from "@/lib/billing/status"

export const metadata = createPageMetadata({
  title: "Табло",
  description: "Преглед на заявените профили и абонамента в Здравен справочник.",
  path: "/dashboard",
  index: false,
})

export default async function DashboardPage() {
  const { user, profile } = await getSessionProfile()
  if (!user) redirect("/login?next=/dashboard")

  const role = isUserRole(profile?.role) ? profile.role : "patient"
  const name = profile?.full_name?.trim()
  const loaded = await loadClaimedProfiles(user.id)
  const premiumCount = loaded.profiles.filter((item) => premiumDashboardOpen(item.isPremium, item.subscriptionStatus)).length
  const freeCount = loaded.profiles.length - premiumCount

  return (
    <AccountShell role={role} eyebrow="Табло" title={name ? `Здравейте, ${name}` : "Табло"} nav={false}>
      {loaded.error ? (
        <GlassCard variant="panel">{friendlyDbError({ message: loaded.error })}</GlassCard>
      ) : loaded.profiles.length === 0 ? (
        <GlassCard variant="panel" className="grid gap-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Нямате заявен профил. Ако лекарят или заведението вече е в справочника, заявете го с имейла от публичната страница. Ако го няма, добавете нов запис.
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
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <GlassCard variant="panel" className="grid gap-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Профили</p>
              <p className="text-2xl font-semibold tabular-nums">{loaded.profiles.length}</p>
            </GlassCard>
            <GlassCard variant="panel" className="grid gap-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Premium</p>
              <p className="text-2xl font-semibold tabular-nums">{premiumCount}</p>
            </GlassCard>
            <GlassCard variant="panel" className="grid gap-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Безплатни</p>
              <p className="text-2xl font-semibold tabular-nums">{freeCount}</p>
            </GlassCard>
          </div>

          <ul className="grid gap-3">
            {loaded.profiles.map((item) => {
              const premium = premiumDashboardOpen(item.isPremium, item.subscriptionStatus)
              return (
                <li key={`${item.kind}-${item.id}`}>
                  <GlassCard variant="panel" className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-medium tracking-wide text-primary uppercase">{item.label}</p>
                        {item.isPremium ? <PremiumBadge /> : null}
                      </div>
                      <h2 className="mt-1 text-lg font-semibold">{item.name}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {premium ? "Premium е активен. В таблото са снимката, статистиката и абонаментът." : "Профилът е потвърден. Редактирайте данните или включете Premium."}
                      </p>
                    </div>
                    <div className="grid gap-2 sm:flex">
                      <Link href={item.editHref} className={buttonVariants({ className: "w-full sm:w-auto" })}>
                        {premium ? "Premium табло" : "Редакция"}
                      </Link>
                      {premium ? null : (
                        <Link
                          href={`/premium?kind=${item.kind}&id=${item.id}`}
                          className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}
                        >
                          Към Premium
                        </Link>
                      )}
                    </div>
                  </GlassCard>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/myprofiles" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
              Моите профили
            </Link>
            <Link href="/dashboard/settings" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
              Настройки и абонамент
            </Link>
          </div>
        </div>
      )}
    </AccountShell>
  )
}
