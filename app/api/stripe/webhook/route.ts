import { NextResponse } from "next/server"
import type Stripe from "stripe"

import { billingLog, isBillingKind, isUuid, syncStripeSubscription, type BillingSyncHint } from "@/lib/billing/subscription"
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
    console.error("[billing] invalid webhook signature", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ message: "Невалиден подпис." }, { status: 400 })
  }

  billingLog("webhook received", { eventType: event.type, eventId: event.id })

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      await syncCheckoutSession(event.type, event.id, event.data.object)
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await syncSubscriptionEvent(event.type, event.id, event.data.object)
    } else if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded") {
      await syncPaidInvoice(event.type, event.id, event.data.object)
    } else {
      billingLog("webhook ignored", { eventType: event.type, eventId: event.id })
    }
  } catch (error) {
    billingLog("webhook failed", {
      eventType: event.type,
      eventId: event.id,
      message: error instanceof Error ? error.message : "unknown",
    })
    return NextResponse.json({ message: "Синхронизацията не мина." }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}

function subscriptionIdOf(subscription: string | Stripe.Subscription | null | undefined) {
  if (!subscription) return null
  return typeof subscription === "string" ? subscription : subscription.id
}

function invoiceSubscriptionId(invoice: Stripe.Invoice) {
  const legacy = "subscription" in invoice ? (invoice as { subscription?: string | Stripe.Subscription | null }).subscription : null
  const direct = subscriptionIdOf(legacy)
  if (direct) return direct
  const parent = invoice.parent
  if (parent?.type === "subscription_details") {
    return subscriptionIdOf(parent.subscription_details?.subscription)
  }
  return null
}

async function loadSubscription(subscriptionId: string) {
  return getStripe().subscriptions.retrieve(subscriptionId)
}

async function rememberProfile(subscription: Stripe.Subscription, hint: BillingSyncHint) {
  const profileId = hint.profileId && isUuid(hint.profileId) ? hint.profileId : null
  const kind = hint.kind && isBillingKind(hint.kind) ? hint.kind : null
  if (!profileId) return subscription
  if (subscription.metadata?.profile_id === profileId && (!kind || subscription.metadata?.kind === kind)) return subscription
  billingLog("writing profile metadata onto subscription", {
    eventType: hint.eventType ?? null,
    eventId: hint.eventId ?? null,
    subscriptionId: subscription.id,
    hasKind: Boolean(kind),
  })
  return getStripe().subscriptions.update(subscription.id, {
    metadata: {
      ...subscription.metadata,
      profile_id: profileId,
      ...(kind ? { kind } : {}),
    },
  })
}

async function applySubscription(subscription: Stripe.Subscription, hint: BillingSyncHint) {
  const saved = await rememberProfile(subscription, hint)
  const result = await syncStripeSubscription(saved, hint)
  if (!result.updated) {
    throw new Error(result.reason === "missing-metadata" ? "Липсва metadata за профила." : "Профилът не е намерен.")
  }
}

async function syncCheckoutSession(eventType: string, eventId: string, session: Stripe.Checkout.Session) {
  if (session.mode !== "subscription") {
    billingLog("checkout is not a subscription", { eventType, eventId, mode: session.mode })
    return
  }

  const profileId = session.metadata?.profile_id || session.client_reference_id || null
  const kind = session.metadata?.kind || null
  if (!profileId || !isUuid(profileId)) {
    billingLog("checkout completed without profile id", {
      eventType,
      eventId,
      hasMetadata: Boolean(session.metadata?.profile_id),
      hasClientReference: Boolean(session.client_reference_id),
    })
    throw new Error("Липсва metadata за профила.")
  }

  let subscriptionId = subscriptionIdOf(session.subscription)
  if (!subscriptionId) {
    const fresh = await getStripe().checkout.sessions.retrieve(session.id, { expand: ["subscription"] })
    subscriptionId = subscriptionIdOf(fresh.subscription)
  }
  if (!subscriptionId) {
    const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id
    if (customerId) {
      const listed = await getStripe().subscriptions.list({ customer: customerId, status: "all", limit: 10 })
      const match = listed.data.find((item) => item.metadata?.profile_id === profileId) ?? listed.data[0]
      subscriptionId = match?.id ?? null
    }
  }
  if (!subscriptionId) {
    billingLog("checkout completed without subscription", { eventType, eventId, profileId, hasKind: Boolean(kind) })
    throw new Error("Липсва абонамент към плащането.")
  }

  const subscription = await loadSubscription(subscriptionId)
  await applySubscription(subscription, { kind, profileId, eventType, eventId })
}

async function syncSubscriptionEvent(eventType: string, eventId: string, subscription: Stripe.Subscription) {
  const fresh = await loadSubscription(subscription.id)
  await applySubscription(fresh, {
    kind: fresh.metadata?.kind || subscription.metadata?.kind || null,
    profileId: fresh.metadata?.profile_id || subscription.metadata?.profile_id || null,
    eventType,
    eventId,
  })
}

async function syncPaidInvoice(eventType: string, eventId: string, invoice: Stripe.Invoice) {
  const subscriptionId = invoiceSubscriptionId(invoice)
  if (!subscriptionId) {
    billingLog("paid invoice has no subscription", { eventType, eventId })
    return
  }
  const subscription = await loadSubscription(subscriptionId)
  await applySubscription(subscription, {
    kind: subscription.metadata?.kind || null,
    profileId: subscription.metadata?.profile_id || null,
    eventType,
    eventId,
  })
}
