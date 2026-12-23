"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { NewsCard } from "@/components/news/news-card"
import type { NewsListItem } from "@/lib/supabase/queries/news"

const desktopQuery = "(min-width: 1024px)"

function pageCountFor(count: number, perView: number) {
  return Math.max(1, Math.ceil(count / perView))
}

export function HomeNewsSlider({ items }: { items: NewsListItem[] }) {
  const scrollerRef = useRef<HTMLUListElement>(null)
  const frame = useRef(0)
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  const [perView, setPerView] = useState(1)
  const [ready, setReady] = useState(false)

  const readLayout = useCallback(() => {
    const el = scrollerRef.current
    const perView = window.matchMedia(desktopQuery).matches ? 3 : 1
    const count = pageCountFor(items.length, perView)
    if (!el) return { perView, count, index: 0 }
    const max = el.scrollWidth - el.clientWidth
    const index = max <= 1 ? 0 : Math.round((el.scrollLeft / max) * (count - 1))
    return { perView, count, index: Math.min(count - 1, Math.max(0, index)) }
  }, [items.length])

  const sync = useCallback(() => {
    const next = readLayout()
    setPages(next.count)
    setPage(next.index)
    setPerView(next.perView)
    setReady(true)
  }, [readLayout])

  useEffect(() => {
    sync()
    const el = scrollerRef.current
    if (!el) return
    const observer = new ResizeObserver(() => sync())
    observer.observe(el)
    window.addEventListener("resize", sync)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", sync)
      cancelAnimationFrame(frame.current)
    }
  }, [sync])

  function scrollToPage(index: number) {
    const el = scrollerRef.current
    if (!el) return
    const { count } = readLayout()
    const next = Math.min(count - 1, Math.max(0, index))
    const max = el.scrollWidth - el.clientWidth
    const left = count <= 1 ? 0 : (next / (count - 1)) * max
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollTo({ left, behavior: reduce ? "auto" : "smooth" })
  }

  function onScroll() {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(sync)
  }

  const start = page * perView + 1
  const end = Math.min(items.length, start + perView - 1)
  const canSlide = ready && pages > 1
  const arrowClass =
    "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/80 text-primary shadow-sm backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40 lg:inline-flex"

  return (
    <div className="flex flex-col gap-4">
      <p className="sr-only" aria-live="polite">
        {canSlide ? `Показани новини ${start}–${end} от ${items.length}` : `${items.length} новини`}
      </p>
      <div className="relative">
        {canSlide ? (
          <button
            type="button"
            className={`${arrowClass} left-2`}
            aria-label="Предишни новини"
            disabled={page === 0}
            onClick={() => scrollToPage(page - 1)}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
        ) : null}
        <ul
          ref={scrollerRef}
          onScroll={onScroll}
          aria-label="Актуални новини"
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 motion-reduce:scroll-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
        {items.map((item, index) => (
          <li key={item.id} className="w-[min(88vw,24rem)] shrink-0 snap-start lg:w-[calc((100%-2rem)/3)]">
            <NewsCard item={item} size="feed" priority={index === 0} />
          </li>
        ))}
        </ul>
        {canSlide ? (
          <button
            type="button"
            className={`${arrowClass} right-2`}
            aria-label="Следващи новини"
            disabled={page >= pages - 1}
            onClick={() => scrollToPage(page + 1)}
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        ) : null}
      </div>
      {canSlide ? (
        <div className="flex items-center justify-center gap-2" role="group" aria-label="Страници на новините">
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Страница ${index + 1}`}
              aria-current={index === page ? "true" : undefined}
              className={
                index === page
                  ? "h-2 w-6 rounded-full bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  : "size-2 rounded-full bg-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              }
              onClick={() => scrollToPage(index)}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
