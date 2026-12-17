import Link from "next/link"
import type { Metadata } from "next"
import { Check } from "lucide-react"

import { UpgradeButton } from "@/components/billing/upgrade-button"
import { createPageMetadata } from "@/components/seo/page-meta"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { getSessionProfile } from "@/lib/auth/session"
import { premiumPriceEuro } from "@/lib/billing/status"
import { displayName } from "@/lib/content/present"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = createPageMetadata({
  title: "Premium",
  description: "Premium профил за лекари и лечебни заведения: знак, снимки, галерия и статистика. 87 € годишно.",
  path: "/premium",
})

const benefits = [
  "Знак Premium и по-видимо място в списъците",
  "Снимка на профила и галерия до 6 кадъра",
  "Услуги, описание, работно време и контакти на едно място",
  "Прегледи на профила за последните 30 дни и общо",
  "Управление на абонамента през Stripe",
]

export default async function PremiumPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; id?: string }>
}) {
  const params = await searchParams
  const focus = params.kind === "doctor" || params.kind === "facility" ? `${params.kind}:${params.id ?? ""}` : ""
  const { user } = await getSessionProfile()
  const profiles = user ? await claimedProfiles(user.id) : []

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-primary">Здравен справочник</p>
        <h1 className="mt-3">Premium за вашия профил</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          По-ясна витрина за лекар или лечебно заведение: снимки, услуги и спокойна статистика, без да променяме безплатните профили.
        </p>
      </div>

      <GlassCard variant="strong" className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-end">
        <div>
          <p className="text-4xl font-semibold tracking-tight text-primary">{premiumPriceEuro} €</p>
          <p className="text-sm text-muted-foreground">годишно за един профил</p>
        </div>
        <ul className="grid gap-3">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex gap-2 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </GlassCard>

      {!user ? (
        <GlassCard variant="panel" className="grid gap-3">
          <h2 className="text-lg font-semibold">Активиране</h2>
          <p className="text-sm text-muted-foreground">Влезте с профила, с който сте заявили лекар или заведение.</p>
          <Link href="/login?next=/premium" className={buttonVariants({ className: "w-full sm:w-auto" })}>
            Вход и активиране
          </Link>
        </GlassCard>
      ) : profiles.length === 0 ? (
        <GlassCard variant="panel" className="grid gap-3">
          <h2 className="text-lg font-semibold">Първо заявете профил</h2>
          <p className="text-sm text-muted-foreground">Premium се включва към вече потвърден лекар или лечебно заведение.</p>
          <Link href="/claim" className={buttonVariants({ className: "w-full sm:w-auto" })}>
            Заяви профил
          </Link>
        </GlassCard>
      ) : (
        <ul className="grid gap-3">
          {profiles.map((profile) => {
            const selected = focus === `${profile.kind}:${profile.id}`
            return (
              <li key={`${profile.kind}-${profile.id}`} id={`${profile.kind}-${profile.id}`}>
                <GlassCard variant="panel" className={`grid gap-4 ${selected ? "ring-1 ring-primary/40" : ""}`}>
                  <div>
                    <p className="text-xs font-medium tracking-wide text-primary uppercase">{profile.label}</p>
                    <h2 className="mt-1 text-lg font-semibold">{profile.name}</h2>
                  </div>
                  {profile.isPremium ? (
                    <Link href={`/dashboard/${profile.kind}/${profile.id}/premium`} className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
                      Отвори Premium таблото
                    </Link>
                  ) : (
                    <UpgradeButton kind={profile.kind} id={profile.id} />
                  )}
                </GlassCard>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-xs text-muted-foreground">
        Плащането минава през Stripe. След потвърждение знакът Premium се появява на публичния профил. Справочникът не е медицинска услуга.
      </p>
    </main>
  )
}

async function claimedProfiles(userId: string) {
  const supabase = await createClient()
  const [doctors, facilities] = await Promise.all([
    supabase.from("doctors").select("id, full_name, title, is_premium").eq("claimed_by", userId).order("full_name"),
    supabase.from("facilities").select("id, name, is_premium").eq("claimed_by", userId).order("name"),
  ])
  return [
    ...(doctors.data ?? []).map((row) => ({
      id: row.id,
      kind: "doctor" as const,
      name: displayName(row.title, row.full_name),
      label: "Лекар",
      isPremium: row.is_premium,
    })),
    ...(facilities.data ?? []).map((row) => ({
      id: row.id,
      kind: "facility" as const,
      name: row.name,
      label: "Заведение",
      isPremium: row.is_premium,
    })),
  ]
}
