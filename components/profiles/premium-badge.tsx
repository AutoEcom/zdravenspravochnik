import { Crown } from "lucide-react"

import { Badge } from "@/components/ui/badge"

export function PremiumBadge() {
  return (
    <Badge variant="warning" title="Premium профил" className="border-warning/40 bg-warning/15 text-warning-foreground">
      <Crown aria-hidden />
      Premium
    </Badge>
  )
}
