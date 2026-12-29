import type { Article, Doctor, Facility, News } from "@/types/database"

import { cleanDisplayName } from "@/lib/content/display-name"
import { newsEditor, newsEditorPageUrl } from "@/lib/content/news-author"
import { openingHoursSpecification } from "@/lib/content/present"
import { articlePublicPath } from "@/lib/content/article-path"
import { defaultOgImagePath } from "@/components/seo/page-meta"
import { operator } from "@/lib/operator"
import { absoluteUrl, canonicalUrl, siteConfig } from "@/lib/site"

function schemaDescription(...values: Array<string | null | undefined>) {
  const source = values.find((value) => value?.trim()) ?? ""
  const text = source
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return text.slice(0, 300) || undefined
}

function defined<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => {
      if (entry === undefined || entry === null || entry === "") return false
      if (Array.isArray(entry) && entry.length === 0) return false
      return true
    })
  )
}

function services(names: string[]) {
  return names.map((name) => ({
    "@type": "MedicalProcedure",
    name: `Консултация по ${name.toLowerCase()}`,
  }))
}

function mapLink(address: string | null) {
  if (!address) return undefined
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
}

function areaServed(locality?: string) {
  return locality
    ? { "@type": "City", name: locality }
    : { "@type": "Country", name: "България" }
}

function contactPoint(phone: string | null) {
  if (!phone) return undefined
  return {
    "@type": "ContactPoint",
    telephone: phone,
    contactType: "reservations",
    availableLanguage: ["bg"],
    areaServed: "BG",
  }
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    legalName: operator.name,
    url: siteConfig.url,
    email: operator.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "София",
      postalCode: "1000",
      addressCountry: "BG",
    },
    logo: {
      "@type": "ImageObject",
      url: canonicalUrl("/logo.png"),
    },
  }
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    inLanguage: "bg-BG",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}

export function physicianJsonLd(
  doctor: Doctor,
  labels?: { specialties?: string[]; locality?: string }
) {
  const name = cleanDisplayName([doctor.title, doctor.full_name].filter(Boolean).join(" "))
  const specialties = labels?.specialties?.length ? labels.specialties : doctor.specialties
  const pageUrl = absoluteUrl(`/${doctor.slug}`)

  return defined({
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": `${pageUrl}#physician`,
    name,
    honorificPrefix: doctor.title,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    description: schemaDescription(doctor.meta_description, doctor.short_description, doctor.bio),
    image: doctor.photo_url,
    telephone: doctor.phone,
    email: doctor.email,
    knowsLanguage: "bg",
    medicalSpecialty: specialties,
    availableService: [...services(specialties), ...(doctor.services ?? []).map((name) => ({ "@type": "Service", name }))],
    paymentAccepted: doctor.accepts_nhif ? "НЗОК" : undefined,
    areaServed: areaServed(labels?.locality),
    contactPoint: contactPoint(doctor.phone),
    hasMap: mapLink(doctor.address),
    address: doctor.address
      ? {
          "@type": "PostalAddress",
          streetAddress: doctor.address,
          addressLocality: labels?.locality,
          addressCountry: "BG",
        }
      : undefined,
    openingHoursSpecification: openingHoursSpecification(doctor.working_hours),
    aggregateRating:
      doctor.review_count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: doctor.rating,
            reviewCount: doctor.review_count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  })
}

export function medicalClinicJsonLd(
  facility: Facility,
  labels?: { specialties?: string[]; locality?: string }
) {
  const specialties = labels?.specialties?.length ? labels.specialties : facility.specialties
  const pageUrl = absoluteUrl(`/${facility.slug}`)

  return defined({
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    "@id": `${pageUrl}#clinic`,
    name: cleanDisplayName(facility.name),
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    description: schemaDescription(facility.meta_description, facility.short_description, facility.description),
    image: facility.photo_url,
    telephone: facility.phone,
    email: facility.email,
    availableLanguage: ["bg"],
    medicalSpecialty: specialties,
    availableService: [...services(specialties), ...(facility.services ?? []).map((name) => ({ "@type": "Service", name }))],
    paymentAccepted: facility.accepts_nhif ? "НЗОК" : undefined,
    areaServed: areaServed(labels?.locality),
    contactPoint: contactPoint(facility.phone),
    hasMap: mapLink(facility.address),
    address: facility.address
      ? {
          "@type": "PostalAddress",
          streetAddress: facility.address,
          addressLocality: labels?.locality,
          addressCountry: "BG",
        }
      : undefined,
    openingHoursSpecification: openingHoursSpecification(facility.working_hours),
    aggregateRating:
      facility.review_count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: facility.rating,
            reviewCount: facility.review_count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  })
}

export function articleJsonLd(article: Article, cover: string | null, section?: string | null) {
  const pageUrl = absoluteUrl(articlePublicPath(article))
  const body = article.content.replace(/[#*[\]()]/g, " ").replace(/\s+/g, " ").trim()

  return defined({
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${pageUrl}#article`,
    headline: article.title,
    description: article.meta_description || article.excerpt || body.slice(0, 160),
    articleSection: section || undefined,
    articleBody: body,
    image: [cover || canonicalUrl(defaultOgImagePath)],
    datePublished: article.published_at,
    dateModified: article.updated_at,
    inLanguage: "bg-BG",
    isAccessibleForFree: true,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    author: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: canonicalUrl("/logo.png"),
      },
    },
  })
}

function newsArticleDates(item: News) {
  const datePublished = item.published_at ?? undefined
  const dateModified = item.updated_at?.trim() || datePublished
  return { datePublished, dateModified }
}

export function newsArticleJsonLd(item: News, cover: string | null) {
  const pageUrl = absoluteUrl(`/novini/${encodeURIComponent(item.slug)}`)
  const body = item.content.replace(/[#*[\]()]/g, " ").replace(/\s+/g, " ").trim()
  const { datePublished, dateModified } = newsArticleDates(item)
  const authorPageUrl = newsEditorPageUrl()

  return defined({
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${pageUrl}#news`,
    headline: item.title,
    description: item.meta_description || item.excerpt || body.slice(0, 160),
    image: [cover || canonicalUrl(defaultOgImagePath)],
    datePublished,
    dateModified,
    inLanguage: "bg-BG",
    isAccessibleForFree: true,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    author: {
      "@type": "Person",
      name: newsEditor.name,
      url: authorPageUrl,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: canonicalUrl("/logo.png"),
      },
    },
  })
}

export function collectionPageJsonLd(input: {
  name: string
  description: string
  path: string
  total: number
  items: { name: string; path: string; position: number }[]
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    inLanguage: "bg-BG",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.total,
      itemListElement: input.items.map((item) => ({
        "@type": "ListItem",
        position: item.position,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function faqPageJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  }
}
