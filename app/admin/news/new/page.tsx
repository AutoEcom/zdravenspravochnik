import { redirect } from "next/navigation"

import { NewsForm } from "@/app/admin/news/news-form"
import { AccountShell } from "@/components/account/account-shell"
import { createPageMetadata } from "@/components/seo/page-meta"
import { getSessionProfile } from "@/lib/auth/session"

export const metadata = createPageMetadata({
  title: "Нова новина",
  description: "Създаване на новина.",
  path: "/admin/news/new",
  index: false,
})

export default async function NewNewsPage() {
  const { user, profile } = await getSessionProfile()
  if (!user) redirect("/login?next=/admin/news/new")
  if (profile?.role !== "admin") redirect("/dashboard")

  return (
    <AccountShell role="admin" eyebrow="Администрация" title="Нова новина">
      <NewsForm
        title=""
        slug=""
        excerpt=""
        content=""
        status="draft"
        coverImageUrl=""
        metaTitle=""
        metaDescription=""
        ogImageUrl=""
        sourceName=""
        sourceUrl=""
        isFeatured={false}
      />
    </AccountShell>
  )
}
