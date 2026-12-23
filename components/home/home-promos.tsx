import Image from "next/image"
import Link from "next/link"

import { PartnerInquiry } from "@/components/home/partner-inquiry"
import { buttonVariants } from "@/components/ui/button"

export function HomePromos() {
  return (
    <div className="grid items-stretch gap-4 sm:grid-cols-2">
      <a
        href="https://myveggy.com/"
        target="_blank"
        rel="noopener sponsored"
        className="group flex h-full min-h-[220px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:p-8"
      >
        <div className="max-w-[16rem] sm:max-w-sm">
          <Image
            src="/logomyveggy.png"
            alt="My Veggy"
            width={162}
            height={56}
            sizes="162px"
            loading="lazy"
            className="h-12 w-auto sm:h-14"
          />
          <h2 className="mt-4 text-balance text-foreground">My Veggy — рецепти за по-лек избор</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">Вегетариански и веган идеи за всеки ден.</p>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <span className="inline-flex h-11 items-center rounded-xl border border-primary/20 bg-white px-4 text-sm font-medium text-primary transition-colors duration-200 group-hover:bg-primary/10">
            Към My Veggy
          </span>
          <span className="text-xs text-muted-foreground">Партньорско представяне</span>
        </div>
      </a>
      <div className="flex h-full min-h-[220px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
        <div className="max-w-sm">
          <h2 className="text-balance">Партньори</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Представете бранда си пред хора, които търсят лекар и здравна информация.
          </p>
        </div>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/articles/category/partneri"
              className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}
            >
              Вижте материалите
            </Link>
            <PartnerInquiry />
          </div>
          <span className="text-xs text-muted-foreground">Спонсорирано</span>
        </div>
      </div>
    </div>
  )
}
