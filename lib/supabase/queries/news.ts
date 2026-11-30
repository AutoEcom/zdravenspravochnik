import type { News } from "@/types/database"

import { cardExcerpt } from "@/lib/content/article-excerpt"
import { createClient } from "@/lib/supabase/server"

export const NEWS_PAGE_SIZE = 12

export type NewsListItem = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  published_at: string | null
  cover_url: string | null
  cover_image_url: string | null
  og_image_url: string | null
  source_name: string | null
  source_url: string | null
  is_featured: boolean
}

const listColumns =
  "id, slug, title, excerpt, content, published_at, cover_url, cover_image_url, og_image_url, source_name, source_url, is_featured"

function toListItem(row: {
  id: string
  slug: string
  title: string
  excerpt: string | null
  content?: string
  published_at: string | null
  cover_url: string | null
  cover_image_url: string | null
  og_image_url?: string | null
  source_name: string | null
  source_url: string | null
  is_featured: boolean
}): NewsListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: cardExcerpt(row.excerpt, row.content),
    published_at: row.published_at,
    cover_url: row.cover_url,
    cover_image_url: row.cover_image_url,
    og_image_url: row.og_image_url ?? null,
    source_name: row.source_name,
    source_url: row.source_url,
    is_featured: row.is_featured,
  }
}

export async function getPublishedNewsPage(page: number) {
  const supabase = await createClient()
  const from = (page - 1) * NEWS_PAGE_SIZE
  const to = from + NEWS_PAGE_SIZE - 1
  const { data, error, count } = await supabase
    .from("news")
    .select(listColumns, { count: "exact" })
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .range(from, to)
  if (error) throw error
  return { rows: (data ?? []).map((row) => toListItem(row)), total: count ?? 0 }
}

export async function getLatestNews(limit = 6) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("news")
    .select(listColumns)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []).map((row) => toListItem(row))
}

export async function getNewsBySlug(slug: string): Promise<News | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("news").select("*").eq("slug", slug).eq("status", "published").maybeSingle()
  if (error) throw error
  return data
}

export async function getRelatedNews(slug: string, limit = 4): Promise<NewsListItem[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("news")
    .select(listColumns)
    .eq("status", "published")
    .neq("slug", slug)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []).map((row) => toListItem(row))
}
