import { Globe, Mail, Phone } from "lucide-react"
import { cn } from "cn"

import { ClaimProfileButton } from "@/components/profiles/claim-profile-button"
import { ShareButton } from "@/components/profiles/share-button"
import { buttonVariants } from "@/components/ui/button"

export function ProfileActions({
  phone,
  email,
  website,
  shareTitle,
  shareUrl,
  claimHref,
  claimed,
}: {
  phone: string | null
  email: string | null
  website: string | null
  shareTitle: string
  shareUrl: string
  claimHref: string
  claimed: boolean
}) {
  return (
    <nav
      aria-label="Бързи действия"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/60 glass px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:rounded-2xl md:border md:p-4"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-2">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
        {phone ? (
          <a
            href={`tel:${phone}`}
            className={buttonVariants({ variant: "accent", size: "lg", className: "w-full" })}
          >
            <Phone />
            Обади се
          </a>
        ) : null}
        {email ? (
          <a
            href={`mailto:${email}`}
            className={cn(buttonVariants({ variant: "primary", size: "lg" }), "hidden w-full md:inline-flex")}
          >
            <Mail />
            Имейл
          </a>
        ) : null}
        {website ? (
          <a
            href={website}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline" }), "hidden w-full md:inline-flex")}
          >
            <Globe />
            Уебсайт
          </a>
        ) : null}
        <ShareButton title={shareTitle} url={shareUrl} className="hidden md:inline-flex" />
      </div>
      <ClaimProfileButton href={claimHref} claimed={claimed} />
      </div>
    </nav>
  )
}
