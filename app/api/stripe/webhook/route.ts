import { NextResponse } from "next/server"
import type Stripe from "stripe"

import { syncStripeSubscription } from "@/lib/billing/subscription"
import { getStripe } from "@/lib/billing/stripe"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!secret) return NextResponse.json({ message: "Липсва STRIPE_WEBHOOK_SECRET." }, { status: 500 })

  const signature = request.headers.get("stripe-signature")
  if (!signature) return NextResponse.json({ message: "Липсва подпис." }, { status: 400 })

  const payload = await request.text()
  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: "Невалиден подпис." }, { status: 400 })
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object
      if (session.mode === "subscription") {
        const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id
        if (subscriptionId) {
          const subscription = await getStripe().subscriptions.retrieve(subscriptionId)
          await syncStripeSubscription(subscription, {
            kind: session.metadata?.kind,
            profileId: session.metadata?.profile_id,
          })
        }
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await syncStripeSubscription(event.data.object)
    }
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: "Синхронизацията не мина." }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
