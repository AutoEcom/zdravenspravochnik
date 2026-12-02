import { cache } from "react"
import Link from "next/link"
import { Newspaper, Search } from "lucide-react"

import { HeaderAuth } from "@/components/layout/header-auth"
import { LogoMark } from "@/components/layout/logo-mark"
import { MobileNav } from "@/components/layout/mobile-nav"
import { ReadingMenu } from "@/components/layout/reading-menu"
import { SearchQueryField } from "@/components/search/search-query-field"
import { getArticleCatalog } from "@/lib/supabase/queries"
import { safeQuery } from "@/lib/supabase/safe"
import type { PublicCategory } from "@/lib/supabase/queries/articles"

const headerSearchClass =
  "h-10 w-full rounded-xl border border-slate-200/80 bg-white/80 px-3 text-sm outline-none transition-colors duration-200 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"

const linkClass =
  "rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors duration-200 hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"

const addProfileClass =
  "h-11 shrink-0 items-center justify-center rounded-xl border border-primary bg-primary/10 px-4 text-sm font-medium text-primary transition-colors duration-200 hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"

const directory = [
  { href: "/specialisti", label: "Специалисти" },
  { href: "/zavedenia", label: "Здравни заведения" },
]

const readingCategories = cache(() => safeQuery(getArticleCatalog, [] as PublicCategory[]))

async function DesktopReading() {
  const categories = await readingCategories()
  return <ReadingMenu categories={categories} variant="desktop" />
}

async function MobileReading() {
  const categories = await readingCategories()
  return <ReadingMenu categories={categories} variant="mobile" />
}

export function Header() {
  return (
    <header className="sticky top-0 z-50">
      <div className="glass rounded-none">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 leading-none focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <LogoMark />
            <span className="flex flex-col">
              <span className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                Здравен
              </span>
              <span className="text-lg font-semibold tracking-tight text-primary">справочник</span>
            </span>
          </Link>

          <form action="/search" className="hidden min-w-0 flex-1 md:block md:max-w-sm">
            <label className="sr-only" htmlFor="header-search">
              Търсене
            </label>
            <SearchQueryField
              id="header-search"
              placeholder="Лекар, специалност или град"
              inputClassName={headerSearchClass}
            />
          </form>

          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Основна">
            {directory.map((item) => (
              <Link key={item.href} href={item.href} className={linkClass}>
                {item.label}
              </Link>
            ))}
            <Link href="/novini" className={`${linkClass} inline-flex items-center gap-1.5`}>
              <Newspaper className="size-4" aria-hidden />
              Новини
            </Link>
            <DesktopReading />
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <Link href="/add" className={`${addProfileClass} hidden sm:inline-flex`}>
              Добави профил
            </Link>
            <HeaderAuth />
            <Link
              href="/search"
              className="inline-flex size-11 items-center justify-center rounded-xl text-foreground transition-colors duration-200 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:hidden"
              aria-label="Търсене"
            >
              <Search className="size-5" />
            </Link>

            <MobileNav>
              <form action="/search" className="p-1">
                <label className="sr-only" htmlFor="menu-search">
                  Търсене
                </label>
                <SearchQueryField
                  id="menu-search"
                  placeholder="Лекар, специалност или град"
                  inputClassName={headerSearchClass}
                />
              </form>
              {directory.map((item) => (
                <Link key={item.href} href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ))}
              <Link href="/novini" className={`${linkClass} inline-flex items-center gap-1.5`}>
                <Newspaper className="size-4" aria-hidden />
                Новини
              </Link>
              <Link href="/add" className={`${addProfileClass} inline-flex sm:hidden`}>
                Добави профил
              </Link>
              <MobileReading />
            </MobileNav>
          </div>
        </div>
      </div>
    </header>
  )
}
