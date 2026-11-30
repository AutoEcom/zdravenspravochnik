import Link from "next/link"
import { redirect } from "next/navigation"

import { AccountShell } from "@/components/account/account-shell"
import { createPageMetadata } from "@/components/seo/page-meta"
import { ListingPagination } from "@/components/search/listing-pagination"
import { buttonVariants } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { Input } from "@/components/ui/input"
import { getSessionProfile } from "@/lib/auth/session"
import { parsePage } from "@/lib/content/listing"
import { formatBgDate } from "@/lib/content/present"
import { createAdminClient } from "@/lib/supabase/admin"

export const metadata = createPageMetadata({
  title: "Новини",
  description: "Списък с новини за публикуване.",
  path: "/admin/news",
  index: false,
})

const statusLabel = {
  draft: "Чернова",
  published: "Публикувана",
  archived: "Архив",
} as const

const PAGE_SIZE = 20

type PageProps = {
  searchParams: Promise<{ q?: string; page?: string }>
}

function searchTerm(value: string | undefined) {
  return (value ?? "").replace(/[%_,().*"'\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80)
}

export default async function AdminNewsPage({ searchParams }: PageProps) {
  const params = await searchParams
  const query = searchTerm(params.q)
  const page = parsePage(params.page)
  const { user, profile } = await getSessionProfile()
  if (!user) redirect(`/login?next=${encodeURIComponent(query ? `/admin/news?q=${query}` : "/admin/news")}`)
  if (profile?.role !== "admin") redirect("/dashboard")

  const admin = createAdminClient()
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1
  let request = admin
    .from("news")
    .select("id, title, slug, status, published_at, updated_at, source_name, is_featured", { count: "exact" })
    .order("updated_at", { ascending: false })
  if (query) {
    request = request.or(`title.ilike.%${query}%,slug.ilike.%${query}%,excerpt.ilike.%${query}%,source_name.ilike.%${query}%`)
  }
  const result = await request.range(from, to)
  const data = result.data ?? []
  const total = result.count ?? 0

  return (
    <AccountShell role="admin" eyebrow="Администрация" title="Новини">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form action="/admin/news" className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-xl">
          <label className="sr-only" htmlFor="news-query">
            Търсене
          </label>
          <Input id="news-query" name="q" defaultValue={query} placeholder="Заглавие, адрес, описание или източник" />
          <button type="submit" className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
            Търси
          </button>
          {query ? (
            <Link href="/admin/news" className={buttonVariants({ variant: "ghost", className: "w-full sm:w-auto" })}>
              Изчисти
            </Link>
          ) : null}
        </form>
        <Link href="/admin/news/new" className={buttonVariants({ variant: "primary", className: "w-full sm:w-auto" })}>
          Нова новина
        </Link>
      </div>
      {result.error ? (
        <GlassCard variant="panel">Списъкът не се зареди. Пуснете supabase/migrations/012_news.sql в SQL Editor.</GlassCard>
      ) : data.length > 0 ? (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            {query ? `„${query}“ · ` : ""}
            {total} {total === 1 ? "новина" : "новини"}
          </p>
          <ul className="grid gap-3">
            {data.map((item) => {
              const when = item.published_at || item.updated_at
              return (
                <li key={item.id}>
                  <GlassCard variant="panel" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="text-lg">{item.title}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[item.slug, item.source_name, item.is_featured ? "Водеща" : null, statusLabel[item.status], when ? formatBgDate(when) : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <Link href={`/admin/news/${item.id}/edit`} className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}>
                      Редакция
                    </Link>
                  </GlassCard>
                </li>
              )
            })}
          </ul>
          <div className="mt-4">
            <ListingPagination page={page} total={total} path="/admin/news" params={{ q: query || undefined }} pageSize={PAGE_SIZE} />
          </div>
        </>
      ) : (
        <GlassCard variant="panel">{query ? "Няма новина с този текст." : "Все още няма новини."}</GlassCard>
      )}
    </AccountShell>
  )
}
