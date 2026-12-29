import { ReviewForm } from "@/components/profiles/review-form"
import { ReviewLogin } from "@/components/profiles/review-login"
import { ViewTotal } from "@/components/profiles/view-count"
import { GlassCard } from "@/components/ui/glass-card"
import { formatBgDate, reviewLabel } from "@/lib/content/present"
import { getPublishedReviewSummary, publicRatingValue } from "@/lib/reviews/public"
import { createClient } from "@/lib/supabase/server"
import type { User } from "@supabase/supabase-js"

const disclaimer =
  "Отзивите са от потребители с Google акаунт. Здравен справочник не гарантира медицинска точност на мненията и не препоръчва конкретен специалист."

function usesGoogle(user: User) {
  return user.app_metadata?.provider === "google" || (user.identities ?? []).some((identity) => identity.provider === "google")
}

export async function ProfileReviews({
  doctorId,
  facilityId,
  slug,
  viewCount = 0,
  hideRating = false,
}: {
  doctorId?: string
  facilityId?: string
  slug: string
  viewCount?: number | null
  hideRating?: boolean
}) {
  const supabase = await createClient()
  const [{ data: userData }, summary] = await Promise.all([
    supabase.auth.getUser(),
    getPublishedReviewSummary(doctorId, facilityId),
  ])
  const google = Boolean(userData.user && usesGoogle(userData.user))
  const { count, average, reviews } = summary

  return (
    <GlassCard>
      <h2>Отзиви</h2>
      {hideRating ? null : count > 0 ? (
        <p className="mt-3 text-sm font-medium">
          Средна оценка {publicRatingValue(average).toFixed(1)} от {reviewLabel(count)}
        </p>
      ) : (
        <div className="mt-3">
          <ViewTotal count={viewCount ?? 0} />
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Все още няма отзиви</p>
        </div>
      )}
      {reviews.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-2xl border border-white/60 bg-white/50 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="min-w-0 break-words text-sm font-medium">{review.authorName}</p>
                {hideRating ? null : <p className="text-sm font-medium">{review.rating.toFixed(0)} / 5</p>}
              </div>
              {review.comment ? <p className="mt-1 text-sm leading-relaxed">{review.comment}</p> : null}
              <p className="mt-2 text-xs text-muted-foreground">{formatBgDate(review.created_at)}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {google ? (
        <ReviewForm doctorId={doctorId} facilityId={facilityId} slug={slug} />
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Отзиви могат да оставят потребители, влезли с Google. <ReviewLogin next={`/${slug}`} />
        </p>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{disclaimer}</p>
    </GlassCard>
  )
}
