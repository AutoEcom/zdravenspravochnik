import { canonicalUrl } from "@/lib/site"

/** Editorial lead for the news section — public facts only. */
export const newsEditor = {
  slug: "ethan-vance",
  /** JSON-LD and structured data (English public name). */
  name: "Dr. Ethan Vance",
  /** Visible name in the Bulgarian interface. */
  displayName: "д-р Итън Ванс",
  path: "/avtor/ethan-vance",
  imagePath: "/authors/ethan-vance.png",
  roleLabel: "докторант по когнитивна невронаука",
  xUrl: "https://x.com/EthanVanceNeuro",
  mediumUrl: "https://ethanvanceneuro.medium.com/",
} as const

export function newsEditorPageUrl() {
  return canonicalUrl(newsEditor.path)
}