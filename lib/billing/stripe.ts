import Stripe from "stripe"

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
  if (!configured) throw new Error("Липсва STRIPE_PREMIUM_PRICE_ID.")
  if (!/^price_[A-Za-z0-9]+$/.test(configured)) throw new Error("STRIPE_PREMIUM_PRICE_ID е невалиден.")

  try {
    const price = await getStripe().prices.retrieve(configured)
    if (!price.active || !price.recurring) throw new Error("STRIPE_PREMIUM_PRICE_ID е невалиден.")
  } catch (error) {
    if (error instanceof Error && error.message === "STRIPE_PREMIUM_PRICE_ID е невалиден.") throw error
    throw new Error("STRIPE_PREMIUM_PRICE_ID е невалиден.")
  }

  return configured
}

export function subscriptionPeriodEnd(subscription: Stripe.Subscription) {
  const itemEnd = subscription.items?.data?.[0]?.current_period_end
  const legacyEnd = "current_period_end" in subscription ? (subscription as { current_period_end?: number | null }).current_period_end : null
  const unix = itemEnd || legacyEnd
  if (!unix) return null
  return new Date(unix * 1000).toISOString()
}
