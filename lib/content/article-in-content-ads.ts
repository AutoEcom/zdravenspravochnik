const minArticleWords = 800
const minBetweenWords = 250
const minBetweenBlocks = 3

function adAfter(count: number, length: number) {
  if (count < 4) return -1
  if (count >= 6 || length > 1800) return 2
  return -1
}

export function plainWordCount(value: string) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .split(/\s+/)
    .filter(Boolean).length
}

function headingOf(block: string) {
  const html = block.match(/^\s*<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/i)
  if (html) {
    return {
      level: Number(html[1]),
      text: html[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
    }
  }
  const lines = block.split("\n").map((line) => line.trim()).filter(Boolean)
  const markdown = lines.length === 1 ? /^(#{2,3})\s+(.+)$/.exec(lines[0]) : null
  if (!markdown) return null
  return { level: markdown[1].length, text: markdown[2].trim() }
}

function isFaqHeading(text: string) {
  return /често задавани въпроси|въпроси и отговори|\bfaq\b/i.test(text)
}

function gapOk(blocks: string[], first: number, second: number) {
  if (second - first < minBetweenBlocks) return false
  if (second >= blocks.length - 1) return false
  return plainWordCount(blocks.slice(first + 1, second + 1).join(" ")) >= minBetweenWords
}

function faqIndex(blocks: string[]) {
  return blocks.findIndex((block, index) => {
    if (index === 0) return false
    const heading = headingOf(block)
    return heading?.level === 2 && isFaqHeading(heading.text)
  })
}

function lastH2Index(blocks: string[]) {
  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    const heading = headingOf(blocks[index])
    if (heading?.level === 2) return index
  }
  return -1
}

function secondSlot(blocks: string[], first: number) {
  const count = blocks.length
  const faq = faqIndex(blocks)
  if (faq >= Math.floor(count * 0.5)) {
    return gapOk(blocks, first, faq - 1) ? faq - 1 : -1
  }

  const last = lastH2Index(blocks)
  if (last >= Math.ceil(count * 0.6)) {
    const before = last - 1
    if (gapOk(blocks, first, before)) return before
  }

  const at = (ratio: number) => Math.round((count - 1) * ratio)
  const min = first + minBetweenBlocks
  const max = Math.min(count - 2, at(0.75))
  const lower = Math.max(min, at(0.6))
  if (lower > max) return -1
  const target = Math.min(Math.max(at(0.68), lower), max)
  return gapOk(blocks, first, target) ? target : -1
}

export function articleInContentSlots(blocks: string[], content: string) {
  const first = adAfter(blocks.length, content.length)
  if (first < 0 || plainWordCount(content) < minArticleWords) return { first, second: -1 }
  return { first, second: secondSlot(blocks, first) }
}
