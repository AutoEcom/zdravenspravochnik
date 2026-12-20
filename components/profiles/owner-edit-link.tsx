import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export function OwnerEditLink({ href }: { href: string }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "outline", className: "shrink-0" })}>
      Редактирай
    </Link>
  )
}
