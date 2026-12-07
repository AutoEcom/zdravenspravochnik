const siteHost = "zdravenspravochnik.com"

export function isExternalHttpUrl(href: string) {
  const value = href.trim()
  if (!/^https?:\/\//i.test(value)) return false
  try {
    const host = new URL(value).hostname.toLowerCase()
    return host !== siteHost && !host.endsWith(`.${siteHost}`)
  } catch {
    return false
  }
}

export function externalAnchorAttributes(href: string) {
  if (!isExternalHttpUrl(href)) return ""
  return ' target="_blank" rel="noopener noreferrer"'
}
