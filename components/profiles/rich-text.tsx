import { externalAnchorAttributes } from "@/lib/content/external-link"

const allowed = new Set(["p", "ul", "ol", "li", "h2", "h3", "h4", "br", "strong", "em", "img", "a"])

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
}

function stripEmbeddedBlocks(value: string) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
}

function safeLink(value: string) {
  const href = value.trim()
  if (/^https?:\/\/[^\s"'<>]+$/i.test(href)) return href
  return ""
}

function sanitizeProfileHtml(value: string) {
  return stripEmbeddedBlocks(value).replace(/<[^>]*>/g, (tag) => {
    const name = tag.match(/^<\/?\s*([a-z0-9]+)/i)?.[1]?.toLowerCase()
    if (!name || !allowed.has(name)) return ""
    if (name === "br") return "<br>"
    if (name === "img") {
      const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1] ?? ""
      if (!/^https:\/\/(?:www\.)?zdravenspravochnik\.com\/wp-content\//i.test(src)) return ""
      return `<img src="${escapeAttr(src)}" alt="">`
    }
    if (name === "a") {
      if (tag.startsWith("</")) return "</a>"
      const href = safeLink(tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1] ?? "")
      if (!href) return ""
      return `<a href="${escapeAttr(href)}"${externalAnchorAttributes(href)}>`
    }
    return tag.startsWith("</") ? `</${name}>` : `<${name}>`
  })
}

export function hasProfileText(value: string | null | undefined) {
  if (!value) return false
  return stripEmbeddedBlocks(value).replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim().length > 0
}

export function ProfileDescription({ html }: { html: string }) {
  const safe = sanitizeProfileHtml(html).trim()
  if (!safe) return null
  if (!/<\s*[a-z]/i.test(safe)) {
    return <p className="max-w-3xl leading-relaxed">{safe}</p>
  }

  return (
    <div
      className="max-w-3xl space-y-3 leading-relaxed [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:font-semibold [&_img]:my-2 [&_img]:max-h-72 [&_img]:w-auto [&_img]:rounded-2xl [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  )
}
