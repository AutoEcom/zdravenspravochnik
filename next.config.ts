import type { NextConfig } from "next";

const legacyCategoryRedirects = [
  ["/category/specialisti", "/specialisti"],
  ["/category/zdravni-zavedenia", "/zavedenia"],
  ["/category/полезно-диети-лекарства-съвети", "/articles"],
] as const

const legacyPageRedirects = [
  ["/здравен-справочник", "/"],
  ["/контакти-2", "/kontakti"],
  ["/за-реклама", "/kontakti"],
  ["/начало", "/"],
  ["/kak-da-se-vkliucha", "/add"],
  ["/chesto-zadavani-vaprosi", "/"],
  ["/sitemap", "/sitemap.xml"],
  ["/approvement", "/"],
  ["/terms-and-conditions", "/obshti-usloviya"],
  ["/mainsearch", "/search"],
  ["/balneolechenie-balneokompleksi-balneokurorti", "/zavedenia"],
  ["/enter", "/login"],
  ["/lost-password", "/login"],
  ["/complete-registration", "/login"],
  ["/register", "/login"],
  ["/members", "/"],
  ["/activity", "/"],
  ["/groups", "/"],
  ["/ratings", "/"],
] as const

function permanentRedirects(source: string, destination: string) {
  const encoded = source
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")
  const sources = encoded === source ? [source] : [source, encoded]
  return sources.flatMap((item) => [
    { source: item, destination, statusCode: 301 as const },
    { source: `${item}/`, destination, statusCode: 301 as const },
  ])
}

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.zdravenspravochnik.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ztrryqhjkyqcyuisqnwq.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "zdravenspravochnik.com",
        pathname: "/wp-content/**",
      },
      {
        protocol: "https",
        hostname: "www.zdravenspravochnik.com",
        pathname: "/wp-content/**",
      },
    ],
  },
  async redirects() {
    const category = legacyCategoryRedirects.flatMap(([source, destination]) =>
      permanentRedirects(source, destination),
    )
    const legacyPages = legacyPageRedirects.flatMap(([source, destination]) =>
      permanentRedirects(source, destination),
    )
    const vitaminArticle = "как-да-разберем-че-имаме-недостиг-на-ви"
    const vitaminSources = [`/${vitaminArticle}`, `/${encodeURIComponent(vitaminArticle)}`]
    const vitaminRedirects = vitaminSources.flatMap((source) => [
      { source, destination: "/lipsa-na-vitamini", statusCode: 301 as const },
      { source: `${source}/`, destination: "/lipsa-na-vitamini", statusCode: 301 as const },
    ])
    const stamboliyskiOfficial = "/meditsinski-tsentar-1-stamboliyski-eood-plovdiv"
    const stamboliyskiRedirects = ["/mbplr-stamboliyski-eood-plovdiv"].flatMap((source) => [
      { source, destination: stamboliyskiOfficial, statusCode: 301 as const },
      { source: `${source}/`, destination: stamboliyskiOfficial, statusCode: 301 as const },
    ])
    const reniOfficial = "/d-r-reni-kirilova-aippdp-eood-sofia"
    const reniRedirects = [
      "/d-r-reni-kirilova-asdpip-asdpip-eood-sofia",
      "/reni-kirilova-oralna-hirurgiya-sofia",
      "/reni-kirilova-obshtopraktikuvasht-lekar-po-dentalna-meditsina-sofia",
    ].flatMap((source) => [
      { source, destination: reniOfficial, statusCode: 301 as const },
      { source: `${source}/`, destination: reniOfficial, statusCode: 301 as const },
    ])

    return [
      ...stamboliyskiRedirects,
      ...reniRedirects,
      ...vitaminRedirects,
      { source: "/sitemap_index.xml", destination: "https://zdravenspravochnik.com/sitemap.xml", statusCode: 301 },
      { source: "/sitemap_index.xml/", destination: "https://zdravenspravochnik.com/sitemap.xml", statusCode: 301 },
      { source: "/zashto-da-se-vkliucha", destination: "/add", statusCode: 301 },
      { source: "/zashto-da-se-vkliucha/", destination: "/add", statusCode: 301 },
      { source: "/own-search", destination: "/search", permanent: true },
      { source: "/own-search/", destination: "/search", permanent: true },
      { source: "/tag/:slug", destination: "/specialisti", permanent: true },
      { source: "/tag/:slug/", destination: "/specialisti", permanent: true },
      ...legacyPages,
      ...category,
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/:path*/",
          destination: "/:path*",
        },
      ],
      afterFiles: [
        {
          source: "/wp-content/uploads/:path*",
          destination: "https://media.zdravenspravochnik.com/:path*",
        },
      ],
    }
  },
  async headers() {
    return [
      {
        source: "/wp-content/uploads/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, stale-while-revalidate=86400",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, max-age=31536000, stale-while-revalidate=86400",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, max-age=31536000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
