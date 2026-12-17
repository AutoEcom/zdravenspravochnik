"use client"

import { useEffect } from "react"
import Script from "next/script"
import { usePathname } from "next/navigation"

function isHome(pathname: string | null) {
  return pathname === "/"
}

export function AdSenseScript() {
  const pathname = usePathname()
  const home = isHome(pathname)
  const premium = pathname === "/premium" || pathname?.startsWith("/premium/")

  useEffect(() => {
    if (!home) return
    const removeAds = () => {
      document.querySelectorAll("ins.adsbygoogle, .google-auto-placed").forEach((node) => node.remove())
    }
    removeAds()
    const observer = new MutationObserver(removeAds)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [home])

  if (home || premium) return null

  return (
    <Script
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3680372047577482"
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  )
}
