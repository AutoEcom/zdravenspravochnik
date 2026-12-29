import { ExternalLink } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { JsonLd } from "@/components/seo/json-ld"
import { createPageMetadata } from "@/components/seo/page-meta"
import { breadcrumbJsonLd } from "@/components/seo/schemas"
import { GlassCard } from "@/components/ui/glass-card"
import { newsEditor } from "@/lib/content/news-author"
import { canonicalUrl } from "@/lib/site"

const description =
  "д-р Итън Ванс — докторант по когнитивна невронаука. Отговаря за редакционния процес при новините в Здравен справочник."

export const metadata: Metadata = createPageMetadata({
  title: newsEditor.displayName,
  description,
  path: newsEditor.path,
  image: newsEditor.imagePath,
})

export default function EthanVanceAuthorPage() {
  const pageUrl = canonicalUrl(newsEditor.path)

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:gap-10 sm:py-16">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: newsEditor.displayName, path: newsEditor.path },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            "@id": `${pageUrl}#profile`,
            url: pageUrl,
            name: newsEditor.name,
            inLanguage: "bg-BG",
            mainEntity: {
              "@type": "Person",
              "@id": `${pageUrl}#person`,
              name: newsEditor.name,
              url: pageUrl,
              image: canonicalUrl(newsEditor.imagePath),
              description,
              sameAs: [newsEditor.xUrl, newsEditor.mediumUrl],
            },
          },
        ]}
      />

      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        <div className="mx-auto shrink-0 sm:mx-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={newsEditor.imagePath}
            alt={newsEditor.displayName}
            width={160}
            height={160}
            className="size-36 rounded-2xl border border-white/80 object-cover shadow-sm sm:size-40"
          />
        </div>
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-sm font-medium tracking-wide text-primary">Редакция на новини</p>
          <h1 className="mt-2">{newsEditor.displayName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{newsEditor.name}</p>
          <p className="mt-2 text-muted-foreground">{newsEditor.roleLabel}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
            <a
              href={newsEditor.xUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Профил в X
              <ExternalLink className="size-3.5 shrink-0 opacity-70" aria-hidden />
            </a>
            <a
              href={newsEditor.mediumUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Medium
              <ExternalLink className="size-3.5 shrink-0 opacity-70" aria-hidden />
            </a>
          </div>
        </div>
      </header>

      <GlassCard variant="panel" className="flex flex-col gap-4 leading-relaxed">
        <h2 className="text-xl">За автора</h2>
        <p>
          {newsEditor.displayName} е {newsEditor.roleLabel}. В публичните си профили пише за мозъчната химия, кортизола и
          здравето на нервната система — области, които често се срещат и в актуалните здравни теми.
        </p>
        <p>
          В Здравен справочник координира подготовката на новините: проследява официални източници, участва в
          обработката на материалите и преглежда текста преди публикуване.
        </p>
      </GlassCard>

      <section className="rounded-2xl border border-slate-200/90 bg-slate-50/80 px-5 py-5 sm:px-6">
        <h2 className="text-lg">Как участват AI инструментите</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          За новините използваме AI инструменти, за да следим по-лесно официални източници и да подготвим първа чернова.
          Всеки текст минава редакционен преглед, преди да излезе в сайта. Това не е медицински съвет и не замества
          преглед при лекар — материалите са само с информативна цел.
        </p>
      </section>

      <p className="text-sm text-muted-foreground">
        <Link href="/novini" className="font-medium text-primary underline-offset-4 hover:underline">
          Към новините
        </Link>
        {" · "}
        <Link href="/za-nas#redakcionna-informaciya" className="font-medium text-primary underline-offset-4 hover:underline">
          Редакционна информация в „За нас“
        </Link>
      </p>
    </main>
  )
}