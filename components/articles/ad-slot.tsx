"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"

const publisher = "ca-pub-3680372047577482"

const units = {
  "article-in-content": { id: "9854520197", format: "fluid", layout: "in-article", responsive: false, minHeight: 120 },
  "article-in-content-2": { id: "1063215829", format: "fluid", layout: "in-article", responsive: false, minHeight: 120 },
  "article-sidebar": { id: "2387093711", format: "auto", layout: undefined, responsive: true, minHeight: 250 },
  "news-top": { id: "8912973613", format: "fluid", layout: "in-article", responsive: false, minHeight: 120 },
  "news-bottom": { id: "7714160750", format: "fluid", layout: "in-article", responsive: false, minHeight: 120 },
  "profile-sidebar": { id: "6286810275", format: "rectangle", layout: undefined, responsive: false, minHeight: 250 },
  "profile-in-content": { id: "3046768377", format: "fluid", layout: "in-article", responsive: false, minHeight: 120 },
} as const

export type AdSlotName = keyof typeof units

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

function isPrivatePath(pathname: string | null) {
  if (!pathname) return false
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/premium" ||
    pathname.startsWith("/premium/") ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/"
  )
}

export function AdSlot({ slot }: { slot: AdSlotName }) {
  const pathname = usePathname()
  const hidden = isPrivatePath(pathname)
  const unit = units[slot]
  const insRef = useRef<HTMLModElement>(null)

  useEffect(() => {
    const node = insRef.current
    if (!node || hidden || node.dataset.adPushed === "1") return
    node.dataset.adPushed = "1"
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // The unit was already requested for this element.
    }
  }, [hidden])

  if (hidden) return null

  const reserve =
    unit.minHeight >= 250 ? "col-start-1 row-start-1 h-[250px]" : "col-start-1 row-start-1 h-[120px]"

  return (
    <div className="grid">
      <div aria-hidden className={reserve} />
      <aside aria-label="Реклама" className="col-start-1 row-start-1 w-full min-w-0">
        <p className="mb-1 text-[11px] font-medium tracking-wide text-muted-foreground">Реклама</p>
        <div className="overflow-hidden">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{
              display: "block",
              textAlign: unit.layout ? "center" : undefined,
              width: unit.format === "rectangle" ? "100%" : undefined,
              height: unit.format === "rectangle" ? 250 : undefined,
            }}
            data-ad-client={publisher}
            data-ad-slot={unit.id}
            data-ad-format={unit.format}
            data-ad-layout={unit.layout}
            data-full-width-responsive={unit.responsive ? "true" : undefined}
          />
        </div>
      </aside>
    </div>
  )
}
