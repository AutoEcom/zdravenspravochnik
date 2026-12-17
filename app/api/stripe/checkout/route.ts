import { NextResponse } from "next/server"

import { managesInPortal } from "@/lib/billing/status"
import {
  billingOriginAllowed,
  isBillingKind,
  isUuid,
  loadOwnedProfile,
  startBillingPortal,
  startPremiumCheckout,
} from "@/lib/billing/subscription"
import { stripeConfigured } from "@/lib/billing/stripe"
import { getSessionProfile } from "@/lib/auth/session"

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

  try {
    if (managesInPortal(profile.subscription_status) && profile.stripe_customer_id) {
      const url = await startBillingPortal(profile, kind)
      return NextResponse.json({ url })
    }
    const url = await startPremiumCheckout(kind, profile, user.email ?? null)
    return NextResponse.json({ url })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: checkoutMessage(error) }, { status: 502 })
  }
}

function checkoutMessage(error: unknown) {
  const message = error instanceof Error ? error.message : ""
  if (/STRIPE_SECRET_KEY/.test(message)) return "Плащанията още не са включени."
  return "Плащането не можа да започне. Опитайте отново."
}
