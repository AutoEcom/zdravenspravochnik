import { createClient } from "@supabase/supabase-js"

import { canonicalUrl } from "@/lib/site"
import type { Database } from "@/lib/supabase/types"

const NEWS_SITEMAP_NS = "http://www.google.com/schemas/sitemap-news/0.9"
const SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
const PUBLICATION_NAME = "Здравен справочник"
const PUBLICATION_LANGUAGE = "bg"
const PAGE_SIZE = 1000

export const revalidate = 3600

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

function publicationDate(value: string | null) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

async function publishedNewsEntries() {
  const supabase = publicClient()
  if (!supabase) return []

  const entries: { loc: string; title: string; publishedAt: string }[] = []
  let from = 0

  while (true) {
    const { data, error } = await supabase
      .from("news")
      .select("slug, title, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw error
    if (!data?.length) break

    for (const row of data) {
      const publishedAt = publicationDate(row.published_at)
      if (!row.slug || !row.title || !publishedAt) continue
      entries.push({
        loc: canonicalUrl(`/novini/${encodeURIComponent(row.slug)}`),
        title: row.title,
        publishedAt,
      })
    }

    if (data.length < PAGE_SIZE) break
    from += PAGE_SIZE
  }

  return entries
}

function newsSitemapXml(entries: { loc: string; title: string; publishedAt: string }[]) {
  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(PUBLICATION_NAME)}</news:name>
        <news:language>${PUBLICATION_LANGUAGE}</news:language>
      </news:publication>
      <news:publication_date>${entry.publishedAt}</news:publication_date>
      <news:title>${escapeXml(entry.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n")

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="${SITEMAP_NS}" xmlns:news="${NEWS_SITEMAP_NS}">
${urls}
</urlset>
`
}

export async function GET() {
  const entries = await publishedNewsEntries()
  return new Response(newsSitemapXml(entries), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
