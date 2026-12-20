import { type NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/middleware"

export async function middleware(request: NextRequest) {
  return await updateSession(request)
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
  ],
}
