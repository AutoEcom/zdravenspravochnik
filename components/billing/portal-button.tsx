"use client"

import { useState } from "react"
import { Lock } from "lucide-react"

import { Button } from "@/components/ui/button"

export function PortalButton({ kind, id }: { kind: "doctor" | "facility"; id: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function open() {
    setPending(true)
    setError(null)
    try {
      const response = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, id }),
      })
      const body = (await response.json().catch(() => null)) as { url?: string; message?: string } | null
      if (!response.ok || !body?.url) {
        setError(body?.message || "Управлението на абонамента не се отвори.")
        setPending(false)
        return
      }
      window.location.assign(body.url)
    } catch {
      setError("Управлението на абонамента не се отвори.")
      setPending(false)
    }
  }

  return (
    <div className="grid gap-2">
      <Button type="button" variant="outline" className="w-full sm:w-auto" disabled={pending} onClick={open}>
        <Lock className="size-4" aria-hidden />
        {pending ? "Пренасочване…" : "Управление на абонамента и фактурите"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Оттук се сменят картата и данните за фирма. Издаване на фактура при заявка. Абонаментът също може да се прекрати.
      </p>
      {error ? <p className="text-sm text-danger-foreground">{error}</p> : null}
    </div>
  )
}
