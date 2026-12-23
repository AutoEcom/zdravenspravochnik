import Image from "next/image"

import { GlassCard } from "@/components/ui/glass-card"

export function ProfileGallery({ title, urls }: { title: string; urls: readonly string[] | null | undefined }) {
  const photos = (urls ?? []).filter((url) => url.startsWith("https://"))
  if (photos.length === 0) return null

  return (
    <GlassCard>
      <h2>{title}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((url, index) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${title} ${index + 1}`}
              className="block overflow-hidden rounded-xl"
            >
              <Image
                src={url}
                alt={`${title} ${index + 1}`}
                width={640}
                height={480}
                unoptimized
                className="aspect-[4/3] w-full object-cover"
              />
            </a>
          </li>
        ))}
      </ul>
    </GlassCard>
  )
}
