import Link from "next/link"

import { PremiumBadge } from "@/components/profiles/premium-badge"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import type { ClaimedProfile } from "@/lib/account/claimed-profiles"
import { premiumDashboardOpen } from "@/lib/billing/status"

export function ClaimedProfileList({ profiles }: { profiles: ClaimedProfile[] }) {
  return (
    <ul className="grid gap-3">
      {profiles.map((profile) => {
        const premium = premiumDashboardOpen(profile.isPremium, profile.subscriptionStatus)
        return (
          <li key={`${profile.kind}-${profile.id}`}>
            <GlassCard variant="panel" className={`grid gap-4 ${premium ? "border-success/30! bg-success/10" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-medium tracking-wide text-primary uppercase">{profile.label}</p>
                    {profile.isPremium ? <PremiumBadge /> : null}
                  </div>
                  <h2 className="mt-1 text-lg font-semibold">{profile.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {premium ? "Снимките, услугите и статистиката се редактират в Premium таблото." : "Профилът е потвърден. Редактирайте данните или включете Premium."}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Link href={profile.editHref} className={buttonVariants({ className: "w-full sm:w-auto" })}>
                  {premium ? "Premium табло" : "Редакция"}
                </Link>
                <Link href={`/${profile.slug}`} className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
                  Публичен профил
                </Link>
                {premium ? null : (
                  <Link
                    href={`/premium?kind=${profile.kind}&id=${profile.id}`}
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
  )
}
