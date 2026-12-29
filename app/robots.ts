import type { MetadataRoute } from "next"

import { canonicalOrigin, canonicalUrl } from "@/lib/site"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/myprofiles", "/api", "/login", "/claim", "/auth"],
    },
    sitemap: [canonicalUrl("/sitemap.xml"), canonicalUrl("/news-sitemap.xml")],
    host: canonicalOrigin(),
  }
}
