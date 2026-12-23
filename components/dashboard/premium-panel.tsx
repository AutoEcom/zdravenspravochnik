"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Lock } from "lucide-react"

import { premiumPriceEuro } from "@/lib/billing/status"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"

export function PremiumPanel({
  kind,
  id,
  active,
  statusLabel,
  periodLabel,
  periodCaption,
  hasCustomer,
  portalOnly,
  notice,
  message,
}: {
  kind: "doctor" | "facility"
  id: string
  active: boolean
  statusLabel: string
  periodLabel: string | null
  periodCaption?: string
  hasCustomer: boolean
  portalOnly: boolean
  notice: "success" | "cancel" | null
  message?: string
}) {
  const [pending, setPending] = useState<"checkout" | "portal" | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (notice === "success") toast.success("Плащането е прието. Статусът се обновява след потвърждение.")
    if (notice === "cancel") toast.message("Плащането е прекъснато.")
  }, [notice])

  async function open(path: "/api/stripe/checkout" | "/api/stripe/portal", mode: "checkout" | "portal") {
    setPending(mode)
    setError(null)
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, id }),
      })
      const body = (await response.json().catch(() => null)) as { url?: string; message?: string } | null
      if (!response.ok || !body?.url) {
        setError(body?.message || "Нещо се обърка. Опитайте отново.")
        setPending(null)
        return
      }
      window.location.assign(body.url)
    } catch {
      setError("Нещо се обърка. Опитайте отново.")
      setPending(null)
    }
  }

  return (
    <GlassCard id="premium" variant="panel" className="grid gap-4">
      <div className="grid gap-1">
        <p className="text-xs font-medium tracking-wide text-primary uppercase">Premium</p>
        <h2 className="text-lg font-semibold">{statusLabel}</h2>
        {periodLabel ? (
          <p className="text-sm">
            <span className="text-muted-foreground">{periodCaption ?? "Валиден до"}: </span>
            <span className="font-medium">{periodLabel}</span>
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">
          {message
            ? message
            : `${premiumPriceEuro} € годишно. На публичния профил се показва знак Premium, а профилът стои по-напред в списъците.`}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        {portalOnly ? null : (
          <Button type="button" className="w-full sm:w-auto" disabled={pending !== null} onClick={() => open("/api/stripe/checkout", "checkout")}>
            <>
              <Lock className="size-4" aria-hidden />
              {pending === "checkout" ? "Пренасочване…" : active ? "Поднови Premium" : "Активирай Premium"}
            </>
          </Button>
        )}
        {hasCustomer ? (
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            disabled={pending !== null}
            onClick={() => open("/api/stripe/portal", "portal")}
          >
            <>
              <Lock className="size-4" aria-hidden />
              {pending === "portal" ? "Пренасочване…" : "Управление на абонамента и фактурите"}
            </>
          </Button>
        ) : null}
      </div>
      {hasCustomer ? (
        <p className="text-xs text-muted-foreground">
          Оттук се сменят картата и данните за фирма. Издаване на фактура при заявка. Абонаментът също може да се прекрати.
        </p>
      ) : null}
      {error ? <p className="text-sm text-danger-foreground">{error}</p> : null}
    </GlassCard>
  )
}
