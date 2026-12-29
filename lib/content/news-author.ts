import { canonicalUrl } from "@/lib/site"

/** Editorial lead for the news section — public facts only. */
export const newsEditor = {
  slug: "ethan-vance",
  name: "Dr. Ethan Vance",
  path: "/avtor/ethan-vance",
  imagePath: "/authors/ethan-vance.png",
  roleLabel: "докторант по когнитивна невронаука",
  xUrl: "https://x.com/EthanVanceNeuro",
  mediumUrl: "https://ethanvanceneuro.medium.com/",
} as const

export function newsEditorPageUrl() {
  return canonicalUrl(newsEditor.path)
}