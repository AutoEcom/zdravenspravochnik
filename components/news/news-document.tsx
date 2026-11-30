import type { Metadata } from "next"

import { NewsView } from "@/components/news/news-view"
import { JsonLd } from "@/components/seo/json-ld"
import { createPageMetadata } from "@/components/seo/page-meta"
import { breadcrumbJsonLd, newsArticleJsonLd } from "@/components/seo/schemas"
import { getSessionProfile } from "@/lib/auth/session"
import { articleOgImage } from "@/lib/content/slug"
import { getArticleCatalog, getRelatedNews } from "@/lib/supabase/queries"
import type { News } from "@/types/database"

export function newsPageMetadata(item: News): Metadata {
  const title = item.meta_title?.trim() || item.title
  const description =
    item.meta_description?.trim() ||
    item.excerpt ||
    item.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160)
  const image = articleOgImage(item)
  const path = `/novini/${encodeURIComponent(item.slug)}`
  const metadata = createPageMetadata({
    title,
    description,
    path,
    image,
    absoluteTitle: Boolean(item.meta_title?.trim()),
    type: "article",
  })

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: item.published_at ?? undefined,
      modifiedTime: item.updated_at,
    },
  }
}

export async function NewsDocument({ item }: { item: News }) {
  const image = articleOgImage(item)
  const [{ profile }, related, catalog] = await Promise.all([
    getSessionProfile(),
    getRelatedNews(item.slug, 6).catch(() => []),
    getArticleCatalog().catch(() => []),
  ])
  const topics = catalog
    .filter((category) => category.slug !== "partneri")
    .map((category) => ({ slug: category.slug, name: category.name, color: category.color_accent }))
  const editHref = profile?.role === "admin" ? `/admin/news/${item.id}/edit` : null
  const path = `/novini/${encodeURIComponent(item.slug)}`

  return (
    <>
      <JsonLd
        data={[
          newsArticleJsonLd(item, image),
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Новини", path: "/novini" },
            { name: item.title, path },
          ]),
        ]}
      />
      <NewsView item={item} related={related} topics={topics} editHref={editHref} />
    </>
  )
}
