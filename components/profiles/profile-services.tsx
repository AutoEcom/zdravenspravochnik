import { GlassCard } from "@/components/ui/glass-card"

export function ProfileServices({ services }: { services: readonly string[] | null | undefined }) {
  const items = (services ?? []).map((item) => item.trim()).filter(Boolean)
  if (items.length === 0) return null

  return (
    <GlassCard>
      <h2>Услуги</h2>
      <ul className="mt-4 grid gap-2">
        {items.map((service) => (
          <li key={service} className="rounded-xl border border-white/60 bg-white/55 px-3 py-2 text-sm">
            {service}
          </li>
        ))}
      </ul>
    </GlassCard>
  )
}
