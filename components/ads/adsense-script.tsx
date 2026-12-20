"use client"

import { useEffect, useState } from "react"
import Script from "next/script"
import { usePathname } from "next/navigation"

const contentPrefixes = ["/articles", "/novini", "/specialisti", "/zavedenia", "/search", "/category"]

const blockedPrefixes = [
  "/premium",
  "/add",
  "/login",
  "/auth",
  "/kontakti",
  "/za-nas",
  "/claim",
  "/dashboard",
  "/myprofiles",
  "/admin",
  "/obshti-usloviya",
  "/politika-za-poveritelnost",
  "/biskvitki",
  "/otgovornost",
  "/design-system",
]

function barePath(pathname: string | null) {
  if (!pathname) return "/"
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1)
  return pathname
}

export function adsBlockedPath(pathname: string | null) {
  const path = barePath(pathname)
  if (path === "/") return true
  return blockedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
}

function contentPath(pathname: string | null) {
  const path = barePath(pathname)
  return contentPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
}

function removePlacedAds(root: ParentNode = document) {
  root.querySelectorAll("ins.adsbygoogle, .google-auto-placed").forEach((node) => node.remove())
}

export function AdsMarker({ allow }: { allow: boolean }) {
  useEffect(() => {
    const root = document.documentElement
    const next = allow ? "on" : "off"
    const previous = root.dataset.ads
    root.dataset.ads = next
    return () => {
      if (root.dataset.ads === next) {
        if (previous) root.dataset.ads = previous
        else delete root.dataset.ads
      }
    }
  }, [allow])

  if (!allow) return null

  return (
    <Script
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3680372047577482"
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  )
}

export function AdSenseScript() {
  const pathname = usePathname()
  const [profileAds, setProfileAds] = useState<"on" | "off" | "unknown">("unknown")

  useEffect(() => {
    const read = () => {
      const value = document.documentElement.dataset.ads
      setProfileAds(value === "on" || value === "off" ? value : "unknown")
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ads"] })
    return () => observer.disconnect()
  }, [pathname])

  const pathBlocked = adsBlockedPath(pathname)
  const show = !pathBlocked && profileAds !== "off" && contentPath(pathname)
  const strip = pathBlocked || profileAds === "off"

  useEffect(() => {
    const cleanDialogs = () => {
      document.querySelectorAll("[data-slot='dialog-content'] ins.adsbygoogle, [data-slot='dialog-content'] .google-auto-placed").forEach((node) => node.remove())
    }
    cleanDialogs()
    const observer = new MutationObserver(cleanDialogs)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!strip) return
    const clean = () => {
      removePlacedAds()
    }
    clean()
    const observer = new MutationObserver(clean)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [strip])

  if (!show) return null

  return (
    <Script
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3680372047577482"
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  )
}
