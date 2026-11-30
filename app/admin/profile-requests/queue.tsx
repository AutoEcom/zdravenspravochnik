"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { markProfileRequest } from "@/app/admin/profile-requests/actions"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { formatBgDate } from "@/lib/content/present"

export type PendingProfileRequest = {
  id: string
  kind: "doctor" | "facility"
  name: string
  city: string
  detail: string
  phone: string
  email: string
  address: string
  website: string
  description: string
  flags: string
  createdAt: string
}

export function ProfileRequestQueue({ items }: { items: PendingProfileRequest[] }) {
  const router = useRouter()
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function decide(id: string, status: "approved" | "rejected") {
    setPendingId(id)
    const result = await markProfileRequest(id, status)
    setPendingId(null)
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    toast.success(result.message)
    router.refresh()
  }

  if (items.length === 0) {
    return <GlassCard variant="panel">Няма чакащи заявки за включване.</GlassCard>
  }

  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <GlassCard variant="panel" className="grid gap-3">
            <div>
              <p className="text-xs font-medium text-primary">{item.kind === "doctor" ? "Специалист" : "Заведение"}</p>
              <h2 className="mt-1 text-lg">{item.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {[item.city, item.detail, formatBgDate(item.createdAt)].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-2 text-sm">
                {[item.phone, item.email, item.address, item.website].filter(Boolean).join(" · ")}
              </p>
              {item.flags ? <p className="mt-1 text-sm text-muted-foreground">{item.flags}</p> : null}
              {item.description ? <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{item.description}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" disabled={pendingId === item.id} onClick={() => decide(item.id, "approved")}>
                Обработена
              </Button>
              <Button type="button" variant="outline" disabled={pendingId === item.id} onClick={() => decide(item.id, "rejected")}>
                Отхвърли
              </Button>
            </div>
          </GlassCard>
        </li>
      ))}
    </ul>
  )
}
