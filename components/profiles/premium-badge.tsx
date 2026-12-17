import { Crown } from "lucide-react"

import { Badge } from "@/components/ui/badge"

export const premiumSurfaceClass = "ring-1 ring-warning/40 shadow-[0_0_32px_rgba(245,158,11,0.16)]"

export function PremiumBadge() {
  return (
    <Badge
      variant="warning"
      title="Premium профил"
      className="border-warning/35 bg-white/75 text-warning-foreground shadow-[0_0_18px_rgba(245,158,11,0.28)] backdrop-blur-md"
    >
      <Crown aria-hidden />
      Premium
    </Badge>
  )
}
