import Link from "next/link"
import { LayoutGrid, Newspaper } from "lucide-react"

import { AdSlot } from "@/components/articles/ad-slot"
import { CategoryIcon } from "@/components/articles/category-icon"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { articleAccent } from "@/lib/content/article-category"
import { formatBgDate } from "@/lib/content/present"
import { getArticleCatalog } from "@/lib/supabase/queries/articles"
import { getLatestNews } from "@/lib/supabase/queries/news"
import { safeQuery } from "@/lib/supabase/safe"

const fallbackTopics = [
  { slug: "simptomi-i-sastoyaniya", name: "Симптоми и състояния", color: null },
  { slug: "izsledvaniya-i-podgotovka", name: "Изследвания и подготовка", color: null },
  { slug: "detsko-zdrave", name: "Детско здраве", color: null },
  { slug: "jensko-zdrave", name: "Женско здраве", color: null },
  { slug: "psihichno-zdrave", name: "Психично здраве", color: null },
  { slug: "saveti-predi-pregled", name: "Съвети преди преглед", color: null },
  { slug: "hranene-i-metabolizam", name: "Хранене и метаболизъм", color: null },
]

export async function ProfileAside({ ads = true, showJoin = true }: { ads?: boolean; showJoin?: boolean }) {
  const [news, categories] = await Promise.all([
    safeQuery(() => getLatestNews(4), []),
    safeQuery(getArticleCatalog, []),
  ])
  const topics =
    categories.length > 0
      ? categories.map((category) => ({
          slug: category.slug,
          name: category.name,
          color: category.color_accent,
        }))
      : fallbackTopics

  return (
    <div className="flex flex-col gap-4">
      {ads ? <AdSlot slot="profile-sidebar" /> : null}
      {showJoin ? (
        <GlassCard variant="panel" className="flex flex-col gap-3">
          <h2 className="text-lg leading-snug">Включете се в Здравен справочник</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Безплатно и управлявайте профила си интуитивно.
          </p>
          <Link href="/add" className={buttonVariants({ variant: "primary", className: "w-full" })}>
            Добави профил
          </Link>
        </GlassCard>
      ) : null}
      {news.length > 0 ? (
        <GlassCard variant="panel" className="flex flex-col gap-3">
          <h2 className="text-lg">Последни новини</h2>
          <ul className="grid gap-1">
            {news.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/novini/${encodeURIComponent(item.slug)}`}
                  className="flex flex-col gap-2 rounded-xl px-1 py-2 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-primary">
                      <Newspaper className="size-3" aria-hidden />
                      Новина
                    </span>
                    {item.is_featured ? (
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Водеща
                      </span>
                    ) : null}
                    {item.source_name ? (
                      <span className="inline-flex max-w-full truncate rounded-full border border-slate-200 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.source_name}
                      </span>
                    ) : null}
                  </span>
                  <span className="line-clamp-2 text-sm font-medium leading-snug">{item.title}</span>
                  {item.published_at ? (
                    <time dateTime={item.published_at} className="text-xs text-muted-foreground">
                      {formatBgDate(item.published_at)}
                    </time>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </GlassCard>
      ) : null}
      <GlassCard variant="panel" className="flex flex-col gap-3">
        <h2 className="text-lg">Полезно</h2>
        <ul className="grid gap-1">
          <li>
            <Link
              href="/articles"
              className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="inline-flex size-5 items-center justify-center text-primary">
                <LayoutGrid className="size-4" aria-hidden />
              </span>
              Всички теми
            </Link>
          </li>
          {topics.map((topic) => (
            <li key={topic.slug}>
              <Link
                href={`/articles/category/${topic.slug}`}
                className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span className="inline-flex size-5 items-center justify-center" style={{ color: articleAccent(topic.color) }}>
                  <CategoryIcon slug={topic.slug} className="size-4" />
                </span>
                {topic.name}
              </Link>
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  )
}
