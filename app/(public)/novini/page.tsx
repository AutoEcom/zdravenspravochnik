import type { Metadata } from "next"
import { Newspaper } from "lucide-react"

import { NewsCard } from "@/components/news/news-card"
import { JsonLd } from "@/components/seo/json-ld"
import { createPageMetadata } from "@/components/seo/page-meta"
import { breadcrumbJsonLd, collectionPageJsonLd } from "@/components/seo/schemas"
import { ListingPagination } from "@/components/search/listing-pagination"
import { GlassCard } from "@/components/ui/glass-card"
import { parsePage, withPage } from "@/lib/content/listing"
import { NEWS_PAGE_SIZE, getPublishedNewsPage } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"

const description =
  "Актуални новини от здравната система — НЗОК, Министерство на здравеопазването, регулации и решения. Новостите в Българското здравеопазване."

type PageProps = {
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const page = parsePage((await searchParams).page)
  return createPageMetadata({
    title: page > 1 ? `Новини — страница ${page}` : "Новини",
    description,
    path: withPage("/novini", {}, page),
    index: page === 1,
  })
}

export default async function NewsPage({ searchParams }: PageProps) {
  const page = parsePage((await searchParams).page)
  const listing = await safeQuery(() => getPublishedNewsPage(page), { rows: [], total: 0 })
  const path = withPage("/novini", {}, page)

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:py-14">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Новини", path: "/novini" },
          ]),
          collectionPageJsonLd({
            name: "Новини",
            description,
            path,
            total: listing.total,
            items: listing.rows.map((item, index) => ({
              name: item.title,
              path: `/novini/${encodeURIComponent(item.slug)}`,
              position: (page - 1) * NEWS_PAGE_SIZE + index + 1,
            })),
          }),
        ]}
      />
      <div className="max-w-[65ch]">
        <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
          <Newspaper className="size-4" aria-hidden />
          Канал
        </p>
        <h1 className="mt-2">Новини</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{description}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          Информацията е събрана от официални източници и е предназначена за излъчване в Здравен Справочник.
        </p>
      </div>
      {listing.rows.length > 0 ? (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listing.rows.map((item) => (
              <li key={item.id}>
                <NewsCard item={item} />
              </li>
            ))}
          </ul>
          <ListingPagination page={page} total={listing.total} path="/novini" params={{}} pageSize={NEWS_PAGE_SIZE} />
        </>
      ) : (
        <GlassCard variant="panel">Все още няма публикувани новини.</GlassCard>
      )}
    </main>
  )
}
