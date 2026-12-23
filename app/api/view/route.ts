import { NextResponse } from "next/server"

import { createAdminClient } from "@/lib/supabase/admin"

const tables = {
  doctor: "doctors",
  facility: "facilities",
  article: "articles",
} as const

type Target = keyof typeof tables

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

const crawlerUa =
  /googlebot|google-inspectiontool|bingbot|yandex(?:bot|images)|applebot|ahrefs(?:bot)?|semrush(?:bot)?|gptbot|chatgpt-user|bytespider|petalbot|facebookexternalhit|facebot|duckduckbot|baiduspider|slurp|ia_archiver|mj12bot|dotbot|rogerbot|linkedinbot|twitterbot|slackbot|discordbot|telegrambot|whatsapp|crawler|spider/i

function isCrawler(request: Request) {
  return crawlerUa.test(request.headers.get("user-agent") ?? "")
}

export async function POST(request: Request) {
  if (isCrawler(request)) return NextResponse.json({ counted: false })

  const body = (await request.json().catch(() => null)) as { type?: string; id?: string } | null
  const type = body?.type
  const id = body?.id?.trim() ?? ""
  if ((type !== "doctor" && type !== "facility" && type !== "article") || !isUuid(id)) {
    return NextResponse.json({ counted: false })
  }

  const header = request.headers.get("cookie") ?? ""
  const current = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("zs-seen="))
    ?.slice("zs-seen=".length)
  const seen = new Set(decodeURIComponent(current ?? "").split(".").filter(Boolean))
  if (seen.has(id)) return NextResponse.json({ counted: false })

  const admin = createAdminClient()
  const table = tables[type as Target]
  const incremented = await (
    admin.rpc as unknown as (
      fn: "increment_view_count",
      args: { p_table: string; p_id: string },
    ) => Promise<{ data: number | null; error: { message: string } | null }>
  )("increment_view_count", { p_table: table, p_id: id })
  if (incremented.error || typeof incremented.data !== "number") {
    return NextResponse.json({ counted: false })
  }

  if (type === "doctor" || type === "facility") {
    try {
      await admin.rpc("bump_profile_view_day", { p_type: type, p_id: id })
    } catch {
      // The total counter above already succeeded. Daily stats wait for migration 015.
    }
  }

  seen.add(id)
  const value = [...seen].slice(-30).join(".")
  const response = NextResponse.json({ counted: true })
  response.cookies.set("zs-seen", value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  })
  return response
}
