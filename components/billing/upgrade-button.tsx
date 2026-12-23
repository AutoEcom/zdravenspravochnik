"use client"

import { useState } from "react"
import { Lock } from "lucide-react"

import { Button } from "@/components/ui/button"

export function UpgradeButton({
  kind,
  id,
  label = "Активирай Premium",
}: {
  kind: "doctor" | "facility"
  id: string
  label?: string
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setPending(true)
    setError(null)
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, id }),
      })
      const body = (await response.json().catch(() => null)) as { url?: string; message?: string } | null
      if (!response.ok || !body?.url) {
        setError(body?.message || "Плащането не можа да започне.")
        setPending(false)
        return
      }
      window.location.assign(body.url)
    } catch {
      setError("Плащането не можа да започне.")
      setPending(false)
    }
  }

  return (
    <div className="grid gap-2">
      <Button type="button" className="w-full sm:w-auto" disabled={pending} onClick={start}>
        <Lock className="size-4" aria-hidden />
        {pending ? "Пренасочване…" : label}
      </Button>
      {error ? <p className="text-sm text-danger-foreground">{error}</p> : null}
    </div>
  )
}
