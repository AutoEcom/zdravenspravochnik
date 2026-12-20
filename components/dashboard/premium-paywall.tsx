import Link from "next/link"
import { Lock } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"

const locked = ["Снимка и галерия", "Услуги", "Статистика за 30 дни", "Premium табло"]

export function PremiumPaywall({ href }: { href: string }) {
  return (
    <GlassCard variant="panel" className="grid gap-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Lock className="size-4" aria-hidden />
        </span>
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">Premium</h2>
          <p className="text-sm text-muted-foreground">
            Снимките, галерията, услугите и статистиката са в Premium таблото. Безплатният редактор остава за контакти и описание.
          </p>
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {locked.map((item) => (
          <li key={item} className="flex items-center gap-2 rounded-xl bg-white/50 px-3 py-2 text-sm text-muted-foreground" title="Част от Premium">
            <Lock className="size-3.5 text-primary" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
      <Link href={href} className={buttonVariants({ className: "w-full sm:w-auto" })}>
        Активирай Premium
      </Link>
    </GlassCard>
  )
}
