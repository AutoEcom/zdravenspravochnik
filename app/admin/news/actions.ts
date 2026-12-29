"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { getSessionProfile } from "@/lib/auth/session"
import { slugifyTitle } from "@/lib/content/slug"
import { createAdminClient } from "@/lib/supabase/admin"
import type { NewsInsert } from "@/types/database"

export type NewsFormState = { ok: boolean; message: string } | null

function textValue(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max)
}

function cleanHttps(value: string, emptyMessage?: string) {
  if (!value) return emptyMessage ? { error: emptyMessage } : { value: null as string | null }
  if (!/^https:\/\/\S+$/i.test(value)) return { error: "Адресът трябва да започва с https://." }
  return { value }
}

async function requireAdmin() {
  const { user, profile } = await getSessionProfile()
  if (!user || profile?.role !== "admin") return null
  return user
}

export async function saveNews(_prev: NewsFormState, formData: FormData): Promise<NewsFormState> {
  const user = await requireAdmin()
  if (!user) return { ok: false, message: "Само администратор може да записва новини." }

  const id = String(formData.get("id") ?? "").trim()
  const editing = /^[0-9a-f-]{36}$/i.test(id)
  const title = textValue(formData, "title", 180)
  const slugInput = textValue(formData, "slug", 160)
  const slug = slugifyTitle(slugInput || title, 160)
  const excerpt = textValue(formData, "excerpt", 500)
  const content = textValue(formData, "content", 60000)
  const intent = String(formData.get("intent") ?? "save")
  const statusInput = String(formData.get("status") ?? "draft")
  const selected = statusInput === "published" || statusInput === "archived" ? statusInput : "draft"
  const status = intent === "publish" ? "published" : selected
  const previousSlug = slugifyTitle(String(formData.get("previous_slug") ?? ""), 160)
  const metaTitle = textValue(formData, "meta_title", 70)
  const metaDescription = textValue(formData, "meta_description", 180)
  const og = cleanHttps(textValue(formData, "og_image_url", 500))
  const coverInput = cleanHttps(textValue(formData, "cover_url", 500))
  const sourceName = textValue(formData, "source_name", 160)
  const sourceUrlInput = cleanHttps(textValue(formData, "source_url", 500))
  const isFeatured = formData.get("is_featured") === "1"

  if (!title) return { ok: false, message: "Въведете заглавие." }
  if (!slug) return { ok: false, message: "Въведете адрес на новината." }
  if ("error" in og && og.error) return { ok: false, message: og.error }
  if ("error" in coverInput && coverInput.error) return { ok: false, message: coverInput.error }
  if ("error" in sourceUrlInput && sourceUrlInput.error) return { ok: false, message: sourceUrlInput.error }
  if (status === "published" && content.length < 40) {
    return { ok: false, message: "Публикуваната новина трябва да има текст." }
  }

  const admin = createAdminClient()
  const { data: clash, error: clashError } = await admin.from("news").select("id").eq("slug", slug).maybeSingle()
  if (clashError) {
    return { ok: false, message: "Пуснете supabase/migrations/012_news.sql в SQL Editor." }
  }
  if (clash && clash.id !== id) return { ok: false, message: "Този адрес вече се използва." }

  let publishedAt: string | null = null
  if (editing) {
    const { data: current, error: currentError } = await admin.from("news").select("published_at").eq("id", id).maybeSingle()
    if (currentError || !current) return { ok: false, message: "Не успяхме да заредим новината." }
    publishedAt = current.published_at
  }
  if (status === "published" && !publishedAt) publishedAt = new Date().toISOString()

  const payload: NewsInsert = {
    title,
    slug,
    excerpt: excerpt || null,
    content,
    status,
    cover_url: coverInput.value,
    cover_image_url: coverInput.value,
    og_image_url: og.value,
    meta_title: metaTitle || null,
    meta_description: metaDescription || null,
    source_name: sourceName || null,
    source_url: sourceUrlInput.value,
    is_featured: isFeatured,
    published_at: publishedAt,
    ...(editing ? {} : { author_id: user.id }),
  }

  const saved = editing
    ? await admin.from("news").update(payload).eq("id", id).select("id, slug").maybeSingle()
    : await admin.from("news").insert(payload).select("id, slug").single()
  if (saved.error || !saved.data) {
    return { ok: false, message: "Записът не мина. Пуснете supabase/migrations/012_news.sql в SQL Editor." }
  }

  revalidatePath("/novini")
  revalidatePath(`/novini/${saved.data.slug}`)
  revalidatePath("/")
  revalidatePath("/admin/news")
  revalidatePath("/sitemap.xml")
  revalidatePath("/news-sitemap.xml")
  if (previousSlug && previousSlug !== saved.data.slug) revalidatePath(`/novini/${previousSlug}`)

  if (!editing) redirect(`/admin/news/${saved.data.id}/edit?saved=1`)
  const message =
    status === "published" ? "Новината е публикувана." : status === "archived" ? "Новината е архивирана." : "Черновата е запазена."
  return { ok: true, message }
}
