import Link from "next/link"
import { Newspaper } from "lucide-react"

import { AdSlot } from "@/components/articles/ad-slot"
import { ArticleBody } from "@/components/articles/article-body"
import { ArticleBreadcrumb } from "@/components/articles/article-breadcrumb"
import { CategoryIcon } from "@/components/articles/category-icon"
import { ShareButton } from "@/components/profiles/share-button"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { articleAccent } from "@/lib/content/article-category"
import { formatBgDate } from "@/lib/content/present"
import { articleCover } from "@/lib/content/slug"
import { newsEditor } from "@/lib/content/news-author"
import { absoluteUrl } from "@/lib/site"
import type { NewsListItem } from "@/lib/supabase/queries/news"
import type { News } from "@/types/database"

const fallbackTopics = [
  { slug: "simptomi-i-sastoyaniya", name: "Симптоми и състояния", color: null },
  { slug: "izsledvaniya-i-podgotovka", name: "Изследвания и подготовка", color: null },
  { slug: "detsko-zdrave", name: "Детско здраве", color: null },
  { slug: "jensko-zdrave", name: "Женско здраве", color: null },
  { slug: "psihichno-zdrave", name: "Психично здраве", color: null },
  { slug: "saveti-predi-pregled", name: "Съвети преди преглед", color: null },
  { slug: "hranene-i-metabolizam", name: "Хранене и метаболизъм", color: null },
]

export function NewsView({
  item,
  related = [],
  topics = [],
  editHref = null,
}: {
  item: News
  related?: NewsListItem[]
  topics?: { slug: string; name: string; color?: string | null }[]
  editHref?: string | null
}) {
  const cover = articleCover(item)
  const published = item.published_at
  const updated =
    published && item.updated_at && new Date(item.updated_at).getTime() - new Date(published).getTime() > 60_000
      ? item.updated_at
      : null
  const path = `/novini/${encodeURIComponent(item.slug)}`
  const topicLinks = topics.length > 0 ? topics : fallbackTopics

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-8">
        <article className="flex flex-col gap-6">
          <header className="flex max-w-[72ch] flex-col gap-3">
            <ArticleBreadcrumb
              items={[
                { name: "Начало", href: "/" },
                { name: "Новини", href: "/novini" },
                { name: item.title },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                <Newspaper className="size-4" aria-hidden />
                Новини
              </p>
              {item.is_featured ? (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                  Водеща
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-start justify-between gap-3 border-t-2 border-primary pt-4">
              <h1 className="min-w-0 flex-1">{item.title}</h1>
              {editHref ? (
                <Link href={editHref} className={buttonVariants({ variant: "outline", className: "shrink-0" })}>
                  Редактирай
                </Link>
              ) : null}
            </div>
            {item.source_name ? (
              <p className="text-sm text-muted-foreground">
                Източник:{" "}
                {item.source_url ? (
                  <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">
                    {item.source_name}
                  </a>
                ) : (
                  <span className="font-medium text-foreground">{item.source_name}</span>
                )}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <p>
                Подготвена от{" "}
                <Link
                  href={newsEditor.path}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {newsEditor.displayName}
                </Link>
              </p>
              {published ? <time dateTime={published}>Публикувана на {formatBgDate(published)}</time> : null}
              {updated ? <time dateTime={updated}>Обновена на {formatBgDate(updated)}</time> : null}
              <ShareButton title={item.title} url={absoluteUrl(path)} className="h-9 w-auto px-3" />
            </div>
          </header>
          <AdSlot slot="news-top" />
          {cover ? (
            <div className="aspect-video overflow-hidden rounded-2xl bg-white/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt={item.title} className="h-full w-full object-cover" />
            </div>
          ) : null}
          <GlassCard variant="panel">
            <ArticleBody content={item.content} ads={false} />
          </GlassCard>
          <AdSlot slot="news-bottom" />
          <p className="text-sm text-muted-foreground">
            Новината е информативна и не замества преглед, диагноза или назначение от лекар.
          </p>
        </article>
        <GlassCard className="flex flex-col gap-4">
          <h2 className="text-xl">Намерете специалист</h2>
          <p className="leading-relaxed text-muted-foreground">
            Ако новината ви насочи към преглед, отворете публикуваните лекари или търсете по специалност и град.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/specialisti" className={buttonVariants({ variant: "primary", className: "w-full sm:w-auto" })}>
              Намерете специалист
            </Link>
            <Link href="/search" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
              Търсене
            </Link>
          </div>
        </GlassCard>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        {related.length > 0 ? (
          <GlassCard variant="panel" className="flex flex-col gap-3">
            <h2 className="text-lg">Последни новини</h2>
            <ul className="grid gap-1">
              {related.map((relatedItem) => {
                const thumb = articleCover(relatedItem)
                return (
                  <li key={relatedItem.id}>
                    <Link
                      href={`/novini/${encodeURIComponent(relatedItem.slug)}`}
                      className="flex min-h-11 items-center gap-3 rounded-xl px-1 py-2 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="glass flex h-14 w-20 shrink-0 items-center justify-center rounded-xl text-primary">
                          <Newspaper className="size-4" aria-hidden />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-medium leading-snug">{relatedItem.title}</span>
                        {relatedItem.published_at ? (
                          <time dateTime={relatedItem.published_at} className="mt-1 block text-xs text-muted-foreground">
                            {formatBgDate(relatedItem.published_at)}
                          </time>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </GlassCard>
        ) : null}
        <GlassCard variant="panel" className="flex flex-col gap-3">
          <h2 className="text-lg">Полезно</h2>
          <ul className="grid gap-1">
            {topicLinks.map((topic) => (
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
      </aside>
    </main>
  )
}
