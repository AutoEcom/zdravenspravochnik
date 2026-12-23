import Link from "next/link"
import { Newspaper } from "lucide-react"

import { GlassCard } from "@/components/ui/glass-card"
import { formatBgDate } from "@/lib/content/present"
import { articleCover } from "@/lib/content/slug"
import type { NewsListItem } from "@/lib/supabase/queries/news"

export function NewsCard({
  item,
  titleAs = "h2",
  size = "grid",
  priority = false,
}: {
  item: NewsListItem
  titleAs?: "h2" | "p"
  size?: "grid" | "feed"
  priority?: boolean
}) {
  const cover = articleCover(item)
  const Title = titleAs
  const href = `/novini/${encodeURIComponent(item.slug)}`

  return (
    <Link
      href={href}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <GlassCard
        variant="panel"
        className={
          size === "feed"
            ? "flex h-full min-h-[22rem] flex-col gap-4 transition-shadow duration-200 group-hover:shadow-md"
            : "flex h-full flex-col gap-3 transition-shadow duration-200 group-hover:shadow-md"
        }
      >
        {cover ? (
          <div className={size === "feed" ? "aspect-[16/10] overflow-hidden rounded-xl bg-white/40" : "aspect-video overflow-hidden rounded-xl bg-white/40"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover}
              alt=""
              width={size === "feed" ? 1280 : 960}
              height={size === "feed" ? 800 : 540}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "low"}
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div
            className={
              size === "feed"
                ? "flex aspect-[16/10] items-end rounded-xl bg-gradient-to-br from-primary/15 to-slate-100 p-4"
                : "flex aspect-video items-end rounded-xl bg-gradient-to-br from-primary/15 to-slate-100 p-4"
            }
          >
            <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
              <Newspaper className="size-4" aria-hidden />
              Новини
            </span>
          </div>
        )}
        <span className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-white/80 px-2.5 py-1 text-xs font-medium text-primary">
            <Newspaper className="size-3.5" aria-hidden />
            Новина
          </span>
          {item.is_featured ? (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              Водеща
            </span>
          ) : null}
          {item.source_name ? (
            <span className="inline-flex max-w-full items-center truncate rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-600">
              {item.source_name}
            </span>
          ) : null}
        </span>
        <Title className={size === "feed" ? "text-2xl leading-snug" : "text-xl leading-snug"}>{item.title}</Title>
        {item.excerpt ? (
          <p className={size === "feed" ? "line-clamp-3 text-base leading-relaxed text-muted-foreground" : "line-clamp-3 min-h-[4.275rem] text-sm leading-relaxed text-muted-foreground"}>
            {item.excerpt}
          </p>
        ) : null}
        <time dateTime={item.published_at ?? undefined} className="mt-auto text-sm text-muted-foreground">
          {item.published_at ? formatBgDate(item.published_at) : "\u00a0"}
        </time>
      </GlassCard>
    </Link>
  )
}
