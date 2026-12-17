import Stripe from "stripe"

import { premiumPriceEuro } from "@/lib/billing/status"

const premiumLookupKey = "premium_yearly"

let stripeClient: Stripe | null = null

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  if (!key) throw new Error("Липсва STRIPE_SECRET_KEY.")
  if (!stripeClient) stripeClient = new Stripe(key)
  return stripeClient
}

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim())
}

export async function premiumPriceId() {
  const configured = process.env.STRIPE_PREMIUM_PRICE_ID?.trim()
  if (configured) return configured

  const stripe = getStripe()
  const existing = await stripe.prices.list({ lookup_keys: [premiumLookupKey], limit: 1 })
  const found = existing.data.find((price) => price.active && price.currency === "eur")
  if (found) return found.id

  const created = await stripe.prices.create({
    currency: "eur",
    unit_amount: premiumPriceEuro * 100,
    recurring: { interval: "year" },
    lookup_key: premiumLookupKey,
    transfer_lookup_key: true,
    nickname: "Premium yearly",
    product_data: { name: "Premium" },
  })
  return created.id
}

export function subscriptionPeriodEnd(subscription: Stripe.Subscription) {
  const unix = subscription.items.data[0]?.current_period_end
  if (!unix) return null
  return new Date(unix * 1000).toISOString()
}
