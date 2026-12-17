"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"

export function AdSenseScript() {
  const pathname = usePathname()
  if (pathname === "/premium" || pathname.startsWith("/premium/")) return null

  return (
    <Script
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3680372047577482"
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  )
}
