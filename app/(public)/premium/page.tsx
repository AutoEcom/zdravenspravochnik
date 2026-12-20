import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { Check } from "lucide-react"

import { AuthDialogButton } from "@/components/auth/auth-dialog-button"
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
  description: "Годишен план за заявен профил: без реклами, без „Други специалисти“, приоритет в търсенето и статистика. 87 € годишно.",
  path: "/premium",
})

const benefits = [
  {
    title: "Без реклами",
    text: "На публичния профил не се зареждат рекламни карета.",
  },
  {
    title: "Без „Други специалисти“",
    text: "Под профила не се показват чужди карти. Посетителят остава при вас.",
  },
  {
    title: "Приоритет в търсенето",
    text: "Premium профилите се подреждат преди останалите в списъците и в резултатите.",
  },
  {
    title: "Статистика",
    text: "Зареждания на страницата за последните 30 дни и общо от пускането.",
  },
  {
    title: "Снимка, галерия и услуги",
    text: "Собствена снимка, до 6 кадъра и списък с услугите, които предлагате.",
  },
  {
    title: "SEO заглавие и описание",
    text: "Вие определяте текста, който търсачките показват за профила.",
  },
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
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:py-14">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center">
        <div className="grid gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-primary">Здравен справочник</p>
            <h1 className="mt-3 text-3xl tracking-tight sm:text-4xl">Профилът ви, без чужди реклами</h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Premium е годишен план за лекар или лечебно заведение, което вече е заявило профила си. Страницата остава в справочника, но се показва по-чисто и по-напред.
            </p>
          </div>
          <GlassCard variant="strong" className="grid max-w-xs gap-1">
            <p className="text-4xl font-semibold tracking-tight text-primary">{premiumPriceEuro} €</p>
            <p className="text-sm text-muted-foreground">годишно за един профил</p>
            <p className="mt-2 text-sm">Плащане и фактури през Stripe.</p>
          </GlassCard>
        </div>
        <Image
          src="/premium-offer.webp"
          alt="Premium абонамент за специалисти в Здравен справочник"
          width={720}
          height={720}
          className="mx-auto w-full max-w-72 rounded-3xl"
          priority
        />
      </div>

      {!user ? (
        <GlassCard variant="panel" className="grid gap-3 sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Активиране</h2>
            <p className="mt-1 text-sm text-muted-foreground">Влезте с профила, с който сте заявили лекар или заведение.</p>
          </div>
          <AuthDialogButton
            label="Вход и активиране"
            next="/premium"
            title="Вход и активиране"
            description="Влезте или се регистрирайте. След това оставате тук и избирате профил за Premium."
            className={buttonVariants({ className: "w-full sm:w-auto" })}
          />
        </GlassCard>
      ) : profiles.length === 0 ? (
        <GlassCard variant="panel" className="grid gap-3 sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Първо заявете профил</h2>
            <p className="mt-1 text-sm text-muted-foreground">Premium се включва към вече потвърден лекар или лечебно заведение.</p>
          </div>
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

      <ul className="grid gap-3 sm:grid-cols-2">
        {benefits.map((benefit) => (
          <li key={benefit.title}>
            <GlassCard className="grid h-full gap-2 border-success/30! bg-success/10 shadow-sm backdrop-blur-md">
              <div className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                <h2 className="text-base font-semibold">{benefit.title}</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{benefit.text}</p>
            </GlassCard>
          </li>
        ))}
      </ul>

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
