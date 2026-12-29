import { NextResponse, type NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/middleware"

const BLOCKED_COUNTRIES = new Set(["SG", "CN"])

const LEGITIMATE_CRAWLER =
  /(?:googlebot|google-inspectiontool|adsbot-google|mediapartners-google|storebot-google|bingbot|bingpreview|msnbot|adidxbot|slurp|duckduckbot|baiduspider|yandex(?:bot|images|accessibilitybot)|applebot|facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|discordbot|pinterestbot|whatsapp|telegrambot|embedly|redditbot)/i

const AUTH_PATH =
  /^\/(?:admin(?:\/.*)?|dashboard(?:\/.*)?|myprofiles|claim(?:\/.*)?|login|auth(?:\/.*)?)$/

function requestPath(request: NextRequest) {
  return request.nextUrl.pathname.replace(/\/$/, "") || "/"
}

function isPaymentWebhook(pathname: string) {
  return pathname === "/api/stripe/webhook"
}

function isBlockedCountry(request: NextRequest) {
  const country = request.headers.get("x-vercel-ip-country")?.trim()
  if (!country) return false
  return BLOCKED_COUNTRIES.has(country.toUpperCase())
}

function isLegitimateCrawler(request: NextRequest) {
  return LEGITIMATE_CRAWLER.test(request.headers.get("user-agent") ?? "")
}

export async function middleware(request: NextRequest) {
  const pathname = requestPath(request)

  if (!isPaymentWebhook(pathname) && isBlockedCountry(request) && !isLegitimateCrawler(request)) {
    return new NextResponse("Forbidden", {
      status: 403,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      },
    })
  }

  if (AUTH_PATH.test(pathname)) {
    return await updateSession(request)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/myprofiles",
    "/claim",
    "/claim/:path*",
    "/login",
    "/auth",
    "/auth/:path*",
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
}
