import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { NewsDocument, newsPageMetadata } from "@/components/news/news-document"
import { getNewsBySlug } from "@/lib/supabase/queries"

function normalizeSlug(slug: string) {
  try {
    return decodeURIComponent(slug).normalize("NFC")
  } catch {
    return slug.normalize("NFC")
  }
}

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const slug = normalizeSlug((await params).slug)
  const item = await getNewsBySlug(slug).catch(() => null)
  if (!item) return { title: "Новината не е намерена" }
  return newsPageMetadata(item)
}

export default async function NewsItemPage({ params }: PageProps) {
  const slug = normalizeSlug((await params).slug)
  const item = await getNewsBySlug(slug).catch(() => null)
  if (!item) notFound()
  return <NewsDocument item={item} />
}
