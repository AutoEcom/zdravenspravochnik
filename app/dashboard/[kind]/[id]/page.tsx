import { notFound, redirect } from "next/navigation"

import { ProfileEditor } from "@/app/dashboard/profile-editor"
import { AccountShell } from "@/components/account/account-shell"
import { PremiumPanel } from "@/components/dashboard/premium-panel"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"
import { isPremiumStatus, managesInPortal, subscriptionStatusLabel } from "@/lib/billing/status"
import { friendlyDbError } from "@/lib/claims/errors"
import { displayName, formatBgDate } from "@/lib/content/present"
import { createClient } from "@/lib/supabase/server"
import { GlassCard } from "@/components/ui/glass-card"

export const metadata = {
  title: "Редакция на профил",
  robots: { index: false, follow: false },
}

export default async function EditClaimedProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>
  searchParams: Promise<{ premium?: string }>
}) {
  const { kind, id } = await params
  const premiumQuery = (await searchParams).premium
  const notice = premiumQuery === "success" || premiumQuery === "cancel" ? premiumQuery : null
  if (kind !== "doctor" && kind !== "facility") notFound()

  const { user, profile } = await getSessionProfile()
  if (!user) redirect(`/login?next=/dashboard/${kind}/${id}`)

  const supabase = await createClient()
  const role = isUserRole(profile?.role) ? profile.role : "patient"

  if (kind === "doctor") {
    const { data, error } = await supabase.from("doctors").select("*").eq("id", id).eq("claimed_by", user.id).maybeSingle()
    if (error) {
      return (
        <AccountShell role={role} eyebrow="Табло" title="Редакция">
          <GlassCard variant="panel">{friendlyDbError(error)}</GlassCard>
        </AccountShell>
      )
    }
    if (!data) notFound()
    return (
      <AccountShell role={role} eyebrow="Табло" title="Редакция на лекар">
        <div className="grid gap-4">
        <PremiumPanel
          kind="doctor"
          id={data.id}
          active={isPremiumStatus(data.subscription_status)}
          statusLabel={data.subscription_status ? subscriptionStatusLabel(data.subscription_status) : data.is_premium ? "Premium е включен" : subscriptionStatusLabel(null)}
          periodLabel={data.subscription_status && data.current_period_end ? formatBgDate(data.current_period_end) : null}
          hasCustomer={Boolean(data.stripe_customer_id)}
          portalOnly={managesInPortal(data.subscription_status)}
          notice={notice}
        />
        <ProfileEditor
          kind="doctor"
          id={data.id}
          slug={data.slug}
          name={displayName(data.title, data.full_name)}
          shortDescription={data.short_description ?? ""}
          description={data.bio ?? ""}
          phone={data.phone ?? ""}
          email={data.email ?? ""}
          website={data.website ?? ""}
          hours={data.working_hours ?? {}}
          acceptsNhif={data.accepts_nhif}
          acceptsChildren={data.accepts_children}
          onlineConsultation={data.online_consultation}
        />
        </div>
      </AccountShell>
    )
  }

  const { data, error } = await supabase.from("facilities").select("*").eq("id", id).eq("claimed_by", user.id).maybeSingle()
  if (error) {
    return (
      <AccountShell role={role} eyebrow="Табло" title="Редакция">
        <GlassCard variant="panel">{friendlyDbError(error)}</GlassCard>
      </AccountShell>
    )
  }
  if (!data) notFound()

  return (
    <AccountShell role={role} eyebrow="Табло" title="Редакция на заведение">
      <div className="grid gap-4">
      <PremiumPanel
        kind="facility"
        id={data.id}
        active={isPremiumStatus(data.subscription_status)}
        statusLabel={data.subscription_status ? subscriptionStatusLabel(data.subscription_status) : data.is_premium ? "Premium е включен" : subscriptionStatusLabel(null)}
        periodLabel={data.subscription_status && data.current_period_end ? formatBgDate(data.current_period_end) : null}
        hasCustomer={Boolean(data.stripe_customer_id)}
        portalOnly={managesInPortal(data.subscription_status)}
        notice={notice}
      />
      <ProfileEditor
        kind="facility"
        id={data.id}
        slug={data.slug}
        name={data.name}
        shortDescription={data.short_description ?? ""}
        description={data.description ?? ""}
        phone={data.phone ?? ""}
        email={data.email ?? ""}
        website={data.website ?? ""}
        hours={data.working_hours ?? {}}
        acceptsNhif={data.accepts_nhif}
        acceptsChildren={data.accepts_children}
        onlineConsultation={data.online_consultation}
      />
      </div>
    </AccountShell>
  )
}
