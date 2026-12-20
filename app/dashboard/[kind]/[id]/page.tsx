import { notFound, redirect } from "next/navigation"

import Link from "next/link"

import { ProfileEditor } from "@/app/dashboard/profile-editor"
import { AccountShell } from "@/components/account/account-shell"
import { PremiumPaywall } from "@/components/dashboard/premium-paywall"
import { buttonVariants } from "@/components/ui/button"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"
import { premiumDashboardOpen } from "@/lib/billing/status"
import { friendlyDbError } from "@/lib/claims/errors"
import { displayName } from "@/lib/content/present"
import { createClient } from "@/lib/supabase/server"
import { GlassCard } from "@/components/ui/glass-card"

export const metadata = {
  title: "Редакция на профил",
  robots: { index: false, follow: false },
}

function EditorGate({ kind, id, open }: { kind: "doctor" | "facility"; id: string; open: boolean }) {
  if (open) {
    return (
      <GlassCard variant="panel" className="grid gap-3">
        <p className="text-sm text-muted-foreground">Снимките, галерията и статистиката се редактират в Premium таблото.</p>
        <Link href={`/dashboard/${kind}/${id}/premium`} className={buttonVariants({ className: "w-full sm:w-auto" })}>
          Отвори Premium таблото
        </Link>
      </GlassCard>
    )
  }
  return <PremiumPaywall href={`/premium?kind=${kind}&id=${id}`} />
}

export default async function EditClaimedProfilePage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>
}) {
  const { kind, id } = await params
  if (kind !== "doctor" && kind !== "facility") notFound()

  const { user, profile } = await getSessionProfile()
  if (!user) redirect(`/login?next=/dashboard/${kind}/${id}`)

  const supabase = await createClient()
  const role = isUserRole(profile?.role) ? profile.role : "patient"

  if (kind === "doctor") {
    const { data, error } = await supabase.from("doctors").select("*").eq("id", id).eq("claimed_by", user.id).maybeSingle()
    if (error) {
      return (
        <AccountShell role={role} eyebrow="Табло" title="Редакция" nav={false}>
          <GlassCard variant="panel">{friendlyDbError(error)}</GlassCard>
        </AccountShell>
      )
    }
    if (!data) notFound()
    if (premiumDashboardOpen(data.is_premium, data.subscription_status)) {
      redirect(`/dashboard/doctor/${data.id}/premium`)
    }
    return (
      <AccountShell role={role} eyebrow="Табло" title="Редакция на лекар" nav={false}>
        <div className="grid gap-4">
        <EditorGate kind="doctor" id={data.id} open={premiumDashboardOpen(data.is_premium, data.subscription_status)} />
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
      <AccountShell role={role} eyebrow="Табло" title="Редакция" nav={false}>
        <GlassCard variant="panel">{friendlyDbError(error)}</GlassCard>
      </AccountShell>
    )
  }
  if (!data) notFound()
  if (premiumDashboardOpen(data.is_premium, data.subscription_status)) {
    redirect(`/dashboard/facility/${data.id}/premium`)
  }

  return (
    <AccountShell role={role} eyebrow="Табло" title="Редакция на заведение" nav={false}>
      <div className="grid gap-4">
      <EditorGate kind="facility" id={data.id} open={premiumDashboardOpen(data.is_premium, data.subscription_status)} />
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
