import { Star } from "lucide-react"

import { reviewLabel } from "@/lib/content/present"
import { publicRatingValue } from "@/lib/reviews/public"

export function ProfileRating({
  average,
  count,
  hideRating = false,
}: {
  average: number
  count: number
  hideRating?: boolean
}) {
  if (hideRating) return null

  if (count > 0) {
    return (
      <p className="flex items-center gap-1.5 text-sm font-medium">
        <Star className="size-4 fill-warning text-warning" />
        {publicRatingValue(average).toFixed(1)}
        <span className="font-normal text-muted-foreground">· {reviewLabel(count)}</span>
      </p>
    )
  }

  return <p className="text-sm text-muted-foreground">Все още няма отзиви</p>
}
