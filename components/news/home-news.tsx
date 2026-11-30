import Link from "next/link"
import { Newspaper } from "lucide-react"

import { NewsCard } from "@/components/news/news-card"
import type { NewsListItem } from "@/lib/supabase/queries/news"

export function HomeNews({ items }: { items: NewsListItem[] }) {
  if (items.length === 0) return null

  return (
    <section aria-labelledby="news-heading" className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
            <Newspaper className="size-4" aria-hidden />
            Новини
          </p>
          <h2 id="news-heading" className="mt-1 text-2xl tracking-tight sm:text-3xl">
            Актуално
          </h2>
        </div>
        <Link href="/novini" className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline">
          Всички новини
        </Link>
      </div>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <li key={item.id} className="w-[min(88vw,24rem)] shrink-0 snap-start">
            <NewsCard item={item} size="feed" />
          </li>
        ))}
      </ul>
    </section>
  )
}
