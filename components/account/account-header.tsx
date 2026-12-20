"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { SignOutButton } from "@/components/account/sign-out-button"
import { LogoMark } from "@/components/layout/logo-mark"
import type { UserRole } from "@/types/database"

const links = [
  { href: "/dashboard", label: "Табло" },
  { href: "/myprofiles", label: "Моите профили" },
  { href: "/dashboard/settings", label: "Настройки" },
  { href: "/add", label: "Добави профил" },
  { href: "/claim", label: "Заяви" },
] as const

const adminLinks = [
  { href: "/admin", label: "Клеймове" },
  { href: "/admin/profiles", label: "Профили" },
  { href: "/admin/profile-requests", label: "Заявки" },
  { href: "/admin/articles", label: "Статии" },
  { href: "/admin/news", label: "Новини" },
  { href: "/admin/categories", label: "Категории" },
] as const

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard" || /^\/dashboard\/(doctor|facility)\//.test(pathname)
  }
  if (href === "/myprofiles") return pathname === "/myprofiles"
  if (href === "/dashboard/settings") return pathname === "/dashboard/settings"
  if (href === "/claim") return pathname === "/claim" || pathname.startsWith("/claim/")
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function itemClass(active: boolean) {
  return active
    ? "rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-foreground"
    : "rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground"
}

export function AccountHeader({ role }: { role: UserRole }) {
  const pathname = usePathname()

  return (
    <header className="glass sticky top-0 z-40">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Здравен справочник">
          <LogoMark className="size-9" />
          <span className="hidden text-sm font-semibold text-primary sm:inline">справочник</span>
        </Link>
        <nav className="ml-auto flex flex-wrap items-center justify-end gap-0.5" aria-label="Профил">
          {links.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <Link key={link.href} href={link.href} className={itemClass(active)} aria-current={active ? "page" : undefined}>
                {link.label}
              </Link>
            )
          })}
          {role === "admin"
            ? adminLinks.map((link) => {
                const active = isActive(pathname, link.href)
                return (
                  <Link key={link.href} href={link.href} className={itemClass(active)} aria-current={active ? "page" : undefined}>
                    {link.label}
                  </Link>
                )
              })
            : null}
          <SignOutButton />
        </nav>
      </div>
    </header>
  )
}
