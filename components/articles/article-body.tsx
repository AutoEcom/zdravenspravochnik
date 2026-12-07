import { Fragment, type ReactNode } from "react"

import { AdSlot } from "@/components/articles/ad-slot"
import { articleInContentSlots } from "@/lib/content/article-in-content-ads"
import { looksLikeHtml, sanitizeArticleHtml } from "@/lib/content/article-html"
import { isExternalHttpUrl } from "@/lib/content/external-link"

const proseClass =
  "flex max-w-[72ch] flex-col gap-5 text-[1.0625rem] leading-8 text-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:text-2xl [&_h3]:mt-6 [&_h3]:text-xl [&_h4]:mt-5 [&_h4]:text-lg [&_img]:my-2 [&_img]:max-h-96 [&_img]:w-full [&_img]:rounded-2xl [&_img]:object-cover [&_li]:leading-8 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_p]:leading-8 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"

function htmlBlocks(html: string) {
  const chunks = html
    .split(/(?=<h2\b|<h3\b|<h4\b|<p\b|<ul\b|<ol\b)/i)
    .map((part) => part.trim())
    .filter(Boolean)
  return chunks.length > 0 ? chunks : [html]
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  let last = 0
  let index = 0

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > last) nodes.push(text.slice(last, start))
    if (match[1] && match[2]) {
      const external = isExternalHttpUrl(match[2])
      nodes.push(
        <a
          key={`${keyPrefix}-link-${index}`}
          href={match[2]}
          className="text-primary underline underline-offset-4"
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {match[1]}
        </a>
      )
    } else if (match[3]) {
      nodes.push(<strong key={`${keyPrefix}-strong-${index}`}>{match[3]}</strong>)
    } else if (match[4]) {
      nodes.push(<em key={`${keyPrefix}-em-${index}`}>{match[4]}</em>)
    }
    last = start + match[0].length
    index += 1
  }

  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function linesOf(block: string) {
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
}

function Block({ block, blockIndex }: { block: string; blockIndex: number }) {
  const lines = linesOf(block)
  const heading = lines.length === 1 ? /^(#{1,3})\s+(.+)$/.exec(lines[0]) : null
  if (heading) {
    const text = heading[2]
    if (heading[1].length < 3) return <h2>{inline(text, `h-${blockIndex}`)}</h2>
    return <h3>{inline(text, `h-${blockIndex}`)}</h3>
  }

  if (lines.every((line) => /^[-*]\s+/.test(line))) {
    return (
      <ul className="list-disc space-y-2 pl-5">
        {lines.map((line, lineIndex) => (
          <li key={lineIndex}>{inline(line.replace(/^[-*]\s+/, ""), `ul-${blockIndex}-${lineIndex}`)}</li>
        ))}
      </ul>
    )
  }

  if (lines.every((line) => /^\d+\.\s+/.test(line))) {
    return (
      <ol className="list-decimal space-y-2 pl-5">
        {lines.map((line, lineIndex) => (
          <li key={lineIndex}>{inline(line.replace(/^\d+\.\s+/, ""), `ol-${blockIndex}-${lineIndex}`)}</li>
        ))}
      </ol>
    )
  }

  return (
    <p>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex}>
          {lineIndex > 0 ? <br /> : null}
          {inline(line, `p-${blockIndex}-${lineIndex}`)}
        </span>
      ))}
    </p>
  )
}

export function ArticleBody({ content, ads = true }: { content: string; ads?: boolean }) {
  if (looksLikeHtml(content)) {
    const html = sanitizeArticleHtml(content)
    const blocks = htmlBlocks(html)
    const slots = ads ? articleInContentSlots(blocks, content) : { first: -1, second: -1 }
    return (
      <div className={proseClass}>
        {blocks.map((block, index) => (
          <Fragment key={index}>
            <div dangerouslySetInnerHTML={{ __html: block }} />
            {index === slots.first ? <AdSlot slot="article-in-content" /> : null}
            {index === slots.second ? <AdSlot slot="article-in-content-2" /> : null}
          </Fragment>
        ))}
      </div>
    )
  }

  const blocks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
  const slots = ads ? articleInContentSlots(blocks, content) : { first: -1, second: -1 }

  return (
    <div className={proseClass}>
      {blocks.map((block, blockIndex) => (
        <Fragment key={blockIndex}>
          <Block block={block} blockIndex={blockIndex} />
          {blockIndex === slots.first ? <AdSlot slot="article-in-content" /> : null}
          {blockIndex === slots.second ? <AdSlot slot="article-in-content-2" /> : null}
        </Fragment>
      ))}
    </div>
  )
}
