import { NextResponse } from "next/server"

import { getSessionProfile } from "@/lib/auth/session"
import {
  billingOriginAllowed,
  isBillingKind,
  isUuid,
  loadOwnedProfile,
  startBillingPortal,
} from "@/lib/billing/subscription"
import { stripeConfigured } from "@/lib/billing/stripe"

export async function POST(request: Request) {
  if (!billingOriginAllowed(request)) {
    return NextResponse.json({ message: "Заявката не е от този сайт." }, { status: 403 })
  }
  if (!stripeConfigured()) {
    return NextResponse.json({ message: "Плащанията още не са включени." }, { status: 503 })
  }

  const body = (await request.json().catch(() => null)) as { kind?: string; id?: string } | null
  const kind = body?.kind ?? ""
  const id = body?.id?.trim() ?? ""
  if (!isBillingKind(kind) || !isUuid(id)) {
    return NextResponse.json({ message: "Профилът не е намерен." }, { status: 400 })
  }

  const { user } = await getSessionProfile()
  if (!user) return NextResponse.json({ message: "Влезте в профила си, за да продължите." }, { status: 401 })

  const profile = await loadOwnedProfile(kind, id, user.id)
  if (!profile) return NextResponse.json({ message: "Нямате достъп до този профил." }, { status: 403 })
  if (!profile.stripe_customer_id) {
    return NextResponse.json({ message: "Все още няма абонамент за управление." }, { status: 409 })
  }

  try {
    const url = await startBillingPortal(profile, kind)
    return NextResponse.json({ url })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: portalMessage(error) }, { status: 502 })
  }
}

function portalMessage(error: unknown) {
  const message = error instanceof Error ? error.message : ""
  if (/configuration/i.test(message)) return "Порталът за абонаменти още не е включен в Stripe."
  return "Порталът не можа да се отвори. Опитайте отново."
}
