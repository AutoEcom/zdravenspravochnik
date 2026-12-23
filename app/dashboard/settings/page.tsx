import Link from "next/link"
import { redirect } from "next/navigation"

import { AccountShell } from "@/components/account/account-shell"
import { PortalButton } from "@/components/billing/portal-button"
import { GlassCard } from "@/components/ui/glass-card"
import { createPageMetadata } from "@/components/seo/page-meta"
import { buttonVariants } from "@/components/ui/button"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"
import { loadAccountBilling } from "@/lib/billing/account"

export const metadata = createPageMetadata({
  title: "Настройки",
  description: "Акаунт и абонамент в Здравен справочник.",
  path: "/dashboard/settings",
  index: false,
})

export default async function DashboardSettingsPage() {
  const { user, profile } = await getSessionProfile()
  if (!user) redirect("/login?next=/dashboard/settings")

  const role = isUserRole(profile?.role) ? profile.role : "patient"
  const billing = await loadAccountBilling(user.id)

  return (
    <AccountShell role={role} eyebrow="Акаунт" title="Настройки" nav={false}>
      <div className="grid gap-4">
        <GlassCard variant="panel" className="grid gap-2">
          <h2 className="text-lg font-semibold">Акаунт</h2>
          {profile?.email ? <p className="text-sm font-medium">{profile.email}</p> : null}
          <p className="text-sm leading-relaxed text-muted-foreground">
            Това е имейлът за вход. Име и парола засега не се променят от тази страница.
          </p>
        </GlassCard>

        <section className="grid gap-3" aria-labelledby="billing-heading">
          <div>
            <h2 id="billing-heading" className="text-lg font-semibold">Абонамент</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              План, сигурно плащане с карта или Revolut Pay и управление на абонамента, фактурите и прекратяването.
            </p>
          </div>
          {"error" in billing ? (
            <GlassCard variant="panel">
              <p className="text-sm text-muted-foreground">{billing.error}</p>
            </GlassCard>
          ) : billing.bills.length === 0 ? (
            <GlassCard variant="panel" className="grid gap-3">
              <p className="text-sm text-muted-foreground">Няма заявен профил, към който да се води абонамент.</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link href="/add" className={buttonVariants({ className: "w-full sm:w-auto" })}>Добави профил</Link>
                <Link href="/claim" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>Верифицирай профил</Link>
              </div>
            </GlassCard>
          ) : (
            billing.bills.map((bill) => (
              <GlassCard key={`${bill.kind}-${bill.id}`} variant="panel" className="grid gap-4">
                <div>
                  <p className="text-xs font-medium tracking-wide text-primary uppercase">{bill.kind === "doctor" ? "Лекар" : "Заведение"}</p>
                  <h3 className="mt-1 text-lg font-semibold">{bill.name}</h3>
                </div>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">План</dt>
                    <dd className="mt-1 text-sm font-medium">{bill.plan}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Статус</dt>
                    <dd className="mt-1 text-sm font-medium">{bill.status}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Сума на плана</dt>
                    <dd className="mt-1 text-sm font-medium">{bill.price ?? "Няма"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Последно плащане</dt>
                    <dd className="mt-1 text-sm font-medium">{bill.paid ?? "Няма успешно плащане"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">{bill.period ? bill.periodCaption : "Период"}</dt>
                    <dd className="mt-1 text-sm font-medium">{bill.period ?? "Няма дата"}</dd>
                  </div>
                </dl>
                {bill.note ? <p className="text-sm text-muted-foreground">{bill.note}</p> : null}
                {bill.portal ? <PortalButton kind={bill.kind} id={bill.id} /> : null}
              </GlassCard>
            ))
          )}
        </section>
      </div>
    </AccountShell>
  )
}
