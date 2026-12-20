import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { PremiumEditor } from "@/components/dashboard/premium-editor"
import { PremiumPanel } from "@/components/dashboard/premium-panel"
import { AccountShell } from "@/components/account/account-shell"
import { PremiumBadge } from "@/components/profiles/premium-badge"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"
import { formatBgDate } from "@/lib/content/present"
import { formatCount } from "@/lib/content/listing"
import {
  isPremiumStatus,
  managesInPortal,
  periodCaption,
  premiumDashboardOpen,
  subscriptionNotice,
  subscriptionStatusLabel,
} from "@/lib/billing/status"
import { friendlyDbError } from "@/lib/claims/errors"
import { findCatalogOption, getSearchOptions } from "@/lib/content/catalog"
import { displayName } from "@/lib/content/present"
import { profileViewsLast30Days } from "@/lib/premium/analytics"
import { createClient } from "@/lib/supabase/server"

export const metadata = {
  title: "Premium табло",
  robots: { index: false, follow: false },
}

export default async function PremiumDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>
  searchParams: Promise<{ premium?: string }>
}) {
  const { kind, id } = await params
  if (kind !== "doctor" && kind !== "facility") notFound()
  const premiumQuery = (await searchParams).premium
  const notice = premiumQuery === "success" || premiumQuery === "cancel" ? premiumQuery : null
  const { user, profile } = await getSessionProfile()
  if (!user) redirect(`/login?next=/dashboard/${kind}/${id}/premium`)

  const role = isUserRole(profile?.role) ? profile.role : "patient"
  const supabase = await createClient()
  const loaded = kind === "doctor"
    ? await supabase.from("doctors").select("*").eq("id", id).eq("claimed_by", user.id).maybeSingle()
    : await supabase.from("facilities").select("*").eq("id", id).eq("claimed_by", user.id).maybeSingle()

  if (loaded.error) {
    return (
      <AccountShell role={role} eyebrow="Premium" title="Табло" nav={false}>
        <GlassCard variant="panel">{friendlyDbError(loaded.error)}</GlassCard>
      </AccountShell>
    )
  }
  if (!loaded.data) notFound()
  if (!premiumDashboardOpen(loaded.data.is_premium, loaded.data.subscription_status)) {
    redirect(`/premium?kind=${kind}&id=${id}`)
  }

  const last30 = await profileViewsLast30Days(kind, id)
  const periodLabel = loaded.data.current_period_end ? formatBgDate(loaded.data.current_period_end) : null
  const catalog = await getSearchOptions()
  const specialtyOptions = catalog.specialties.map((item) => ({ name: item.name, slug: item.slug }))
  const selectedSpecialties = (loaded.data.specialties ?? []).map((slug) => findCatalogOption(catalog.specialties, slug)?.slug ?? slug)
  for (const slug of selectedSpecialties) {
    if (!specialtyOptions.some((item) => item.slug === slug)) specialtyOptions.push({ name: slug, slug })
  }
  const name = kind === "doctor" && "full_name" in loaded.data
    ? displayName(loaded.data.title, loaded.data.full_name)
    : "name" in loaded.data
      ? loaded.data.name
      : ""
  const description = "bio" in loaded.data ? loaded.data.bio ?? "" : "description" in loaded.data ? loaded.data.description ?? "" : ""

  return (
    <AccountShell role={role} eyebrow="Premium" title={name} wide nav={false}>
      <div className="mb-6 grid gap-3">
        <GlassCard variant="panel" className="flex flex-col gap-3 border-success/30! bg-success/10 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <PremiumBadge />
              <p className="text-sm font-medium">
                {loaded.data.subscription_status ? subscriptionStatusLabel(loaded.data.subscription_status) : "Premium е включен"}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Редактирайте публичния профил и снимките. Абонаментът се управлява от панела Premium.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href={`/${loaded.data.slug}`} className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
              Публичен профил
            </Link>
            <Link href="/myprofiles" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
              Моите профили
            </Link>
          </div>
        </GlassCard>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="order-2 grid gap-4 lg:order-1">

          <PremiumEditor
            kind={kind}
            id={loaded.data.id}
            name={name}
            shortDescription={loaded.data.short_description ?? ""}
            description={description}
            phone={loaded.data.phone ?? ""}
            email={loaded.data.email ?? ""}
            website={loaded.data.website ?? ""}
            hours={loaded.data.working_hours ?? {}}
            acceptsNhif={loaded.data.accepts_nhif}
            acceptsChildren={loaded.data.accepts_children}
            onlineConsultation={loaded.data.online_consultation}
            services={loaded.data.services ?? []}
            photoUrl={loaded.data.photo_url}
            gallery={loaded.data.gallery ?? []}
            specialtyOptions={specialtyOptions}
            selectedSpecialties={selectedSpecialties}
            metaTitle={loaded.data.meta_title ?? ""}
            metaDescription={loaded.data.meta_description ?? ""}
          />

          <GlassCard variant="panel" className="flex items-center justify-between gap-3 opacity-70">
            <div>
              <p className="text-sm font-medium">Онлайн консултации</p>
              <p className="text-xs text-muted-foreground">Записване на час онлайн ще бъде тук.</p>
            </div>
            <button type="button" disabled title="Скоро ще може да се записва онлайн консултация от профила." className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white/50 px-3 text-sm text-muted-foreground">
              Отвори
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Скоро</span>
            </button>
          </GlassCard>
        </div>

        <div className="order-1 grid content-start gap-4 lg:order-2">
          <PremiumPanel
            kind={kind}
            id={loaded.data.id}
            active={isPremiumStatus(loaded.data.subscription_status)}
            statusLabel={loaded.data.subscription_status ? subscriptionStatusLabel(loaded.data.subscription_status) : loaded.data.is_premium ? "Premium е включен" : subscriptionStatusLabel(null)}
            periodLabel={periodLabel}
            periodCaption={periodCaption(loaded.data.subscription_status)}
            hasCustomer={Boolean(loaded.data.stripe_customer_id)}
            portalOnly={Boolean(loaded.data.subscription_status) ? managesInPortal(loaded.data.subscription_status) : loaded.data.is_premium}
            notice={notice}
            message={subscriptionNotice(loaded.data.subscription_status, loaded.data.is_premium)}
          />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <GlassCard variant="panel" className="grid gap-1" title="Брои се зареждане на страницата, не кликване вътре в нея.">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">30 дни</p>
              <p className="text-2xl font-semibold tabular-nums">{last30 === null ? "—" : formatCount(last30)}</p>
              <p className="text-xs text-muted-foreground">зареждания на профила</p>
            </GlassCard>
            <GlassCard variant="panel" className="grid gap-1" title="Общият брой е от всички зареждания досега.">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Общо</p>
              <p className="text-2xl font-semibold tabular-nums">{formatCount(loaded.data.view_count ?? 0)}</p>
              <p className="text-xs text-muted-foreground">от пускането на профила</p>
            </GlassCard>
          </div>
        </div>
      </div>
    </AccountShell>
  )
}
