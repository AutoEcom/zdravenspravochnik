import { unstable_cache } from "next/cache"
import { createClient as createPublicClient } from "@supabase/supabase-js"

import type { Article, Database } from "@/types/database"

import { topicDisplayCount, topicsDisplayTotal } from "@/lib/content/article-category"
import { cardExcerpt } from "@/lib/content/article-excerpt"
import { articleCover } from "@/lib/content/slug"
import { createClient } from "@/lib/supabase/server"

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createPublicClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export type PublicCategory = {
  id: string
  name: string
  slug: string
  description: string | null
  color_accent: string | null
  cover_image_url: string | null
  sort_order: number
}

export type ArticleListItem = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  published_at: string | null
  cover_url: string | null
  cover_image_url: string | null
  category_id: string | null
  source: string | null
  is_sponsored: boolean
}

export type RelatedArticle = {
  id: string
  slug: string
  title: string
  cover: string | null
  source: string | null
}

export type ReadingGroup = {
  category: PublicCategory
  total: number
  articles: ArticleListItem[]
}

export type ReadingDigest = {
  articleCount: number
  categoryCount: number
  groups: ReadingGroup[]
  latest: ArticleListItem[]
}

export const ARTICLE_PAGE_SIZE = 12

const HOME_SLUGS = ["jensko-zdrave", "detsko-zdrave", "simptomi-i-sastoyaniya", "saveti-predi-pregled"]

const listColumns =
  "id, slug, title, excerpt, published_at, cover_url, cover_image_url, category_id, source, is_sponsored" as const
const listColumnsWithoutSponsor =
  "id, slug, title, excerpt, published_at, cover_url, cover_image_url, category_id, source" as const

type ListRow = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  content?: string | null
  published_at: string | null
  cover_url: string | null
  cover_image_url: string | null
  category_id?: string | null
  source?: string | null
  is_sponsored?: boolean | null
}

function toListItem(article: ListRow | Article): ArticleListItem {
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: cardExcerpt(article.excerpt, "content" in article ? article.content : null),
    published_at: article.published_at,
    cover_url: article.cover_url,
    cover_image_url: article.cover_image_url,
    category_id: article.category_id ?? null,
    source: article.source ?? null,
    is_sponsored: article.is_sponsored === true,
  }
}

export async function getPublishedArticles(limit = 3): Promise<ArticleListItem[]> {
  const supabase = await createClient()
  return loadArticleList(supabase, { limit })
}

const loadArticleCatalog = unstable_cache(
  async (): Promise<PublicCategory[]> => {
    const supabase = publicClient()
    if (!supabase) return []

    const { data, error } = await supabase
      .from("article_categories")
      .select("id, name, slug, description, color_accent, cover_image_url, sort_order")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })

    if (error) throw error
    return data ?? []
  },
  ["article-catalog"],
  { revalidate: 3600 },
)

export async function getArticleCatalog(): Promise<PublicCategory[]> {
  try {
    return await loadArticleCatalog()
  } catch {
    return []
  }
}

export async function getCategoryBySlug(slug: string): Promise<PublicCategory | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("article_categories")
    .select("id, name, slug, description, color_accent, cover_image_url, sort_order")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function getArticleStats(): Promise<{ articleCount: number; categoryCount: number }> {
  const supabase = await createClient()
  const articles = await supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published")
  if (articles.error) throw articles.error
  const categories = await supabase
    .from("article_categories")
    .select("id", { count: "exact", head: true })
    .eq("is_published", true)

  return {
    articleCount: articles.count ?? 0,
    categoryCount: categories.error ? 0 : (categories.count ?? 0),
  }
}

export async function getPublishedArticlesPage(
  page: number,
  categoryId?: string
): Promise<{ rows: ArticleListItem[]; total: number }> {
  const supabase = await createClient()
  const from = (page - 1) * ARTICLE_PAGE_SIZE
  const to = from + ARTICLE_PAGE_SIZE - 1
  let query = supabase
    .from("articles")
    .select(listColumns, { count: "exact" })
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })

  if (categoryId) query = query.eq("category_id", categoryId)

  const { data, error, count } = await query.range(from, to)
  if (error && /is_sponsored/i.test(error.message)) {
    let retry = supabase
      .from("articles")
      .select(listColumnsWithoutSponsor, { count: "exact" })
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
    if (categoryId) retry = retry.eq("category_id", categoryId)
    const fallback = await retry.range(from, to)
    if (fallback.error) throw fallback.error
    return {
      rows: (fallback.data ?? []).map((article) => toListItem(article)),
      total: fallback.count ?? 0,
    }
  }
  if (error && !categoryId && /category_id|source/i.test(error.message)) {
    const fallback = await supabase
      .from("articles")
      .select("id, slug, title, excerpt, published_at, cover_url, cover_image_url", { count: "exact" })
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(from, to)
    if (fallback.error) throw fallback.error
    return {
      rows: (fallback.data ?? []).map((article) => toListItem({ ...article, category_id: null, source: null })),
      total: fallback.count ?? 0,
    }
  }
  if (error) throw error
  return { rows: (data ?? []).map((article) => toListItem(article)), total: count ?? 0 }
}

async function loadArticleList(
  supabase: Awaited<ReturnType<typeof createClient>>,
  options: { categoryId?: string | null; limit: number }
) {
  const base = () =>
    supabase
      .from("articles")
      .select(listColumns)
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(options.limit)

  const filtered = options.categoryId ? base().eq("category_id", options.categoryId) : base()
  const first = await filtered
  if (!first.error) return (first.data ?? []).map((article) => toListItem(article))
  if (/is_sponsored/i.test(first.error.message)) {
    const retryBase = () =>
      supabase
        .from("articles")
        .select(listColumnsWithoutSponsor)
        .eq("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(options.limit)
    const retry = options.categoryId ? retryBase().eq("category_id", options.categoryId) : retryBase()
    const second = await retry
    if (second.error) throw second.error
    return (second.data ?? []).map((article) => toListItem(article))
  }
  if (options.categoryId || !/category_id|source/i.test(first.error.message)) throw first.error

  const fallback = await supabase
    .from("articles")
    .select("id, slug, title, excerpt, published_at, cover_url, cover_image_url")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(options.limit)
  if (fallback.error) throw fallback.error
  return (fallback.data ?? []).map((article) => toListItem({ ...article, category_id: null, source: null }))
}

export async function getRelatedArticles(
  slug: string,
  categoryId: string | null,
  limit = 6
): Promise<RelatedArticle[]> {
  const supabase = await createClient()
  const mapRow = (article: ArticleListItem): RelatedArticle => ({
    id: article.id,
    slug: article.slug,
    title: article.title,
    cover: articleCover(article),
    source: article.source ?? null,
  })

  const primary = categoryId
    ? (await loadArticleList(supabase, { categoryId, limit: limit + 1 })).filter((item) => item.slug !== slug).slice(0, limit)
    : []
  if (primary.length >= limit) return primary.map(mapRow)

  const exclude = new Set([slug, ...primary.map((item) => item.slug)])
  const rest = (await loadArticleList(supabase, { limit: limit + exclude.size }))
    .filter((item) => !exclude.has(item.slug))
    .slice(0, limit - primary.length)
  return [...primary, ...rest].map(mapRow)
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle()

  if (error) throw error
  return data
}

export async function getPublishedCountsByCategory() {
  const counts = await countPublishedByCategory()
  return Object.fromEntries(counts)
}

async function countPublishedByCategory() {
  const supabase = await createClient()
  const counts = new Map<string, number>()
  const pageSize = 1000
  let from = 0

  while (true) {
    const { data, error } = await supabase
      .from("articles")
      .select("category_id")
      .eq("status", "published")
      .range(from, from + pageSize - 1)
    if (error) throw error
    if (!data?.length) break
    for (const row of data) {
      if (!row.category_id) continue
      counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1)
    }
    if (data.length < pageSize) break
    from += pageSize
  }

  return counts
}

const emptyReadingDigest: ReadingDigest = { articleCount: 0, categoryCount: 0, groups: [], latest: [] }

async function loadPublicLatestArticles(limit: number): Promise<ArticleListItem[]> {
  const supabase = publicClient()
  if (!supabase) return []
  const { data, error } = await supabase
    .from("articles")
    .select(listColumns)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []).map((article) => toListItem(article))
}

async function countPublishedByCategoryPublic() {
  const supabase = publicClient()
  const counts = new Map<string, number>()
  if (!supabase) return counts

  const pageSize = 1000
  let from = 0
  while (true) {
    const { data, error } = await supabase
      .from("articles")
      .select("category_id")
      .eq("status", "published")
      .range(from, from + pageSize - 1)
    if (error) throw error
    if (!data?.length) break
    for (const row of data) {
      if (!row.category_id) continue
      counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1)
    }
    if (data.length < pageSize) break
    from += pageSize
  }
  return counts
}

const loadReadingDigest = unstable_cache(
  async (): Promise<ReadingDigest> => {
    const supabase = publicClient()
    if (!supabase) return emptyReadingDigest

    const [articles, categoriesCount] = await Promise.all([
      supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("article_categories").select("id", { count: "exact", head: true }).eq("is_published", true),
    ])
    if (articles.error) throw articles.error
    const stats = {
      articleCount: articles.count ?? 0,
      categoryCount: categoriesCount.error ? 0 : (categoriesCount.count ?? 0),
    }

    let categories: PublicCategory[] = []
    let counts = new Map<string, number>()
    try {
      categories = await getArticleCatalog()
      counts = await countPublishedByCategoryPublic()
    } catch {
      const latest = await loadPublicLatestArticles(3)
      return { ...stats, groups: [], latest }
    }

    const countRecord = Object.fromEntries(counts)
    const articleCount = topicsDisplayTotal(categories, countRecord)
    const withArticles = categories.filter((category) => (counts.get(category.id) ?? 0) > 0)
    const preferred = HOME_SLUGS.flatMap((slug) => {
      const match = withArticles.find((category) => category.slug === slug)
      return match ? [match] : []
    })
    const rest = withArticles.filter((category) => !HOME_SLUGS.includes(category.slug))
    const chosen = [...preferred, ...rest].slice(0, 4)

    if (chosen.length === 0) {
      const latest = await loadPublicLatestArticles(3)
      return { ...stats, articleCount, groups: [], latest }
    }

    const { data, error } = await supabase
      .from("articles")
      .select(listColumns)
      .eq("status", "published")
      .in(
        "category_id",
        chosen.map((category) => category.id)
      )
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(40)

    if (error) {
      const latest = await loadPublicLatestArticles(3)
      return { ...stats, articleCount, groups: [], latest }
    }
    const rows = (data ?? []).map((article) => toListItem(article))
    const groups = chosen.map((category) => ({
      category,
      total: topicDisplayCount(category.slug, counts.get(category.id) ?? 0),
      articles: rows.filter((article) => article.category_id === category.id).slice(0, 2),
    }))

    return { ...stats, articleCount, groups, latest: [] }
  },
  ["reading-digest"],
  { revalidate: 3600 },
)

export async function getReadingDigest(): Promise<ReadingDigest> {
  try {
    return await loadReadingDigest()
  } catch {
    return emptyReadingDigest
  }
}
