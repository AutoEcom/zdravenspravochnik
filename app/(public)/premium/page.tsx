import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { Check, Lock } from "lucide-react"

import { AuthDialogButton } from "@/components/auth/auth-dialog-button"
import { UpgradeButton } from "@/components/billing/upgrade-button"
import { ProfileFaq } from "@/components/profiles/profile-faq"
import { createPageMetadata } from "@/components/seo/page-meta"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { getSessionProfile } from "@/lib/auth/session"
import { premiumPriceEuro } from "@/lib/billing/status"
import { displayName } from "@/lib/content/present"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = createPageMetadata({
  title: "Официален профил с приоритет",
  description:
    "Официален профил с приоритет в каталога, без чужди реклами и без чужди карти до вас. Premium за лекари и лечебни заведения.",
  path: "/premium",
})

const benefits = [
  {
    title: "Нула разсейване на страницата ви",
    text: "Махаме външните рекламни карета, за да не конкурират вашия бранд.",
  },
  {
    title: "Фокус само върху вашия кабинет",
    text: "Секцията „Други специалисти“ не отклонява пациента към колеги в момента на решение.",
  },
  {
    title: "По-висока позиция в каталога",
    text: "Приоритетно подреждане в списъците и категорийните страници по специалност.",
  },
  {
    title: "Витрина, която вдъхва доверие",
    text: "Профилна снимка, галерия и структуриран списък с услугите, които предлагате.",
  },
  {
    title: "Контрол над визията в Google",
    text: "Сами задавате SEO заглавието и мета описанието за вашия профил.",
  },
  {
    title: "Ясна картина на интереса",
    text: "Следите посещенията за последните 30 дни и общо след активирането на Premium.",
  },
]

const faq = [
  {
    question: "Мога ли да получа фактура на фирма/клиника?",
    answer: "Да. Издаване на фактура при заявка / данни за фирма.",
  },
  {
    question: "Какво става, ако не подновя?",
    answer:
      "Профилът остава в справочника, но се връща към стандартния (безплатен) режим — без Premium предимства.",
  },
  {
    question: "Кога се активира Premium?",
    answer: "Само за верифицирани (заявени) профили и след успешно плащане — активирането е веднага.",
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
  const hasClaimedProfile = profiles.length > 0

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-medium text-primary">Здравен справочник</p>
        <h1 className="mt-3 text-3xl tracking-tight sm:text-4xl">Официален профил с приоритет — без конкуренти до вас</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
          Превърнете профила си в представителна страница за вашия кабинет или клиника. Без чужди банери, без чужди карти
          под името ви и с пълен контрол върху това как изглеждате в Google.
        </p>
      </header>

      <Image
        src="/premium-hero.webp"
        alt="Официален Premium профил в Здравен справочник"
        width={1024}
        height={576}
        sizes="100vw"
        priority
        className="h-auto w-full rounded-2xl object-cover object-center"
      />

      <GlassCard variant="strong" className="grid gap-2">
        <p className="text-lg text-muted-foreground line-through">119 € / година</p>
        <p className="text-4xl font-semibold tracking-tight text-primary">{premiumPriceEuro} € / година</p>
        <p className="text-sm text-muted-foreground">≈ 7,25 € / месец · за 1 профил</p>
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            Картови плащания и Revolut Pay · Управление на подновяването по всяко време · Подходящо за лекари и лечебни
            заведения
          </span>
        </p>
      </GlassCard>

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
            <h2 className="text-lg font-semibold">Първо верифицирайте профил</h2>
            <p className="mt-1 text-sm text-muted-foreground">Premium се включва към вече потвърден лекар или лечебно заведение.</p>
          </div>
          <Link href="/claim" className={buttonVariants({ className: "w-full sm:w-auto" })}>
            Верифицирай профил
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
                    <Link
                      href={`/dashboard/${profile.kind}/${profile.id}/premium`}
                      className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}
                    >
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

      {!hasClaimedProfile ? (
        <p className="text-sm text-muted-foreground">
          Нямате заявен профил?{" "}
          <Link href="/add" className="font-medium text-primary underline-offset-4 hover:underline">
            Добави профил
          </Link>
        </p>
      ) : null}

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

      <ProfileFaq items={faq} />

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
        <span>
          Сигурно плащане с карта или Revolut Pay. Premium променя вида и подредбата на публичния профил. Справочникът не
          е медицинска услуга и не препоръчва конкретен специалист.
        </span>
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
