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
  "Dr. Ethan Vance — докторант по когнитивна невронаука. Редакционен надзор на новините в Здравен справочник."

export const metadata: Metadata = createPageMetadata({
  title: newsEditor.name,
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
            { name: newsEditor.name, path: newsEditor.path },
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
            alt={newsEditor.name}
            width={160}
            height={160}
            className="size-36 rounded-2xl border border-white/80 object-cover shadow-sm sm:size-40"
          />
        </div>
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-sm font-medium tracking-wide text-primary">Автор и редакция на новини</p>
          <h1 className="mt-2">{newsEditor.name}</h1>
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
          {newsEditor.name} е {newsEditor.roleLabel}. В публичните си профили споделя интерес към мозъчната химия,
          кортизола и здравето на нервната система — теми, които често пресичат здравните новини и обществените
          дискусии.
        </p>
        <p>
          В Здравен справочник отговаря за редакционния процес при подготовката на новините: следене на официални
          източници, работа с AI инструменти при обработката на материали и финален преглед преди публикация.
        </p>
      </GlassCard>

      <section className="rounded-2xl border border-slate-200/90 bg-slate-50/80 px-5 py-5 sm:px-6">
        <h2 className="text-lg">Прозрачност: AI и редакция</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          При новините се използват AI инструменти за мониторинг на официални източници и за помощ при черновата на
          текстове. Всяка публикация преминава редакционен преглед преди да бъде пусната на сайта. AI не замества
          медицински преглед и не променя факта, че материалите са с информативна цел.
        </p>
      </section>

      <p className="text-sm text-muted-foreground">
        <Link href="/novini" className="font-medium text-primary underline-offset-4 hover:underline">
          Към новините
        </Link>
        {" · "}
        <Link href="/za-nas" className="font-medium text-primary underline-offset-4 hover:underline">
          Редакционна информация в „За нас“
        </Link>
      </p>
    </main>
  )
}