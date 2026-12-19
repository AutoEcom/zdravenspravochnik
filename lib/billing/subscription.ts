import { revalidatePath } from "next/cache"
import type Stripe from "stripe"

import { isPremiumStatus, knownSubscriptionStatus } from "@/lib/billing/status"
import { getStripe, premiumPriceId, subscriptionPeriodEnd } from "@/lib/billing/stripe"
import { siteOrigin } from "@/lib/site"
import { createAdminClient } from "@/lib/supabase/admin"

export type BillingKind = "doctor" | "facility"

const tables = {
  doctor: "doctors",
  facility: "facilities",
} as const

export function isBillingKind(value: string): value is BillingKind {
  return value === "doctor" || value === "facility"
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export function billingOriginAllowed(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin) return false
  if (origin === "https://zdravenspravochnik.com" || origin === "https://www.zdravenspravochnik.com") return true
  if (process.env.NODE_ENV !== "production") {
    try {
      const host = new URL(origin).hostname
      return host === "localhost" || host === "127.0.0.1"
    } catch {
      return false
    }
  }
  return origin === siteOrigin()
}

function appOrigin() {
  return siteOrigin().replace(/\/$/, "")
}

type OwnedProfile = {
  id: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  subscription_status: string | null
  name: string
}

export async function loadOwnedProfile(kind: BillingKind, id: string, userId: string): Promise<OwnedProfile | null> {
  const admin = createAdminClient()
  if (kind === "doctor") {
    const { data, error } = await admin
      .from("doctors")
      .select("id, full_name, title, stripe_customer_id, stripe_subscription_id, subscription_status")
      .eq("id", id)
      .eq("claimed_by", userId)
      .eq("is_claimed", true)
      .maybeSingle()
    if (error || !data) return null
    return {
      id: data.id,
      stripe_customer_id: data.stripe_customer_id,
      stripe_subscription_id: data.stripe_subscription_id,
      subscription_status: data.subscription_status,
      name: [data.title, data.full_name].filter(Boolean).join(" "),
    }
  }

  const { data, error } = await admin
    .from("facilities")
    .select("id, name, stripe_customer_id, stripe_subscription_id, subscription_status")
    .eq("id", id)
    .eq("claimed_by", userId)
    .eq("is_claimed", true)
    .maybeSingle()
  if (error || !data) return null
  return {
    id: data.id,
    stripe_customer_id: data.stripe_customer_id,
    stripe_subscription_id: data.stripe_subscription_id,
    subscription_status: data.subscription_status,
    name: data.name,
  }
}

async function ensureCustomer(kind: BillingKind, profile: OwnedProfile, email: string | null) {
  const stripe = getStripe()
  if (profile.stripe_customer_id) {
    try {
      const customer = await stripe.customers.retrieve(profile.stripe_customer_id)
      if (!customer.deleted) {
        await stripe.customers.update(profile.stripe_customer_id, { preferred_locales: ["bg"] })
        return profile.stripe_customer_id
      }
    } catch (error) {
      const missing = error instanceof Error && /No such customer/i.test(error.message)
      if (!missing) throw error
    }
  }

  const customer = await stripe.customers.create({
    email: email ?? undefined,
    name: profile.name || undefined,
    preferred_locales: ["bg"],
    metadata: { kind, profile_id: profile.id },
  })
  const admin = createAdminClient()
  const { error } = await admin.from(tables[kind]).update({ stripe_customer_id: customer.id }).eq("id", profile.id)
  if (error) throw error
  return customer.id
}

export async function startPremiumCheckout(kind: BillingKind, profile: OwnedProfile, email: string | null) {
  const stripe = getStripe()
  const customer = await ensureCustomer(kind, profile, email)
  const price = await premiumPriceId()
  const returnPath = `/dashboard/${kind}/${profile.id}/premium`
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: profile.id,
    locale: "bg",
    line_items: [{ price, quantity: 1 }],
    success_url: `${appOrigin()}${returnPath}?premium=success`,
    cancel_url: `${appOrigin()}${returnPath}?premium=cancel`,
    metadata: { kind, profile_id: profile.id },
    subscription_data: { metadata: { kind, profile_id: profile.id } },
  })
  if (!session.url) throw new Error("Stripe Checkout не върна адрес.")
  return session.url
}

export async function startBillingPortal(profile: OwnedProfile, kind: BillingKind) {
  if (!profile.stripe_customer_id) throw new Error("Няма запис за плащане.")
  const stripe = getStripe()
  await stripe.customers.update(profile.stripe_customer_id, { preferred_locales: ["bg"] })
  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    locale: "bg",
    return_url: `${appOrigin()}/dashboard/${kind}/${profile.id}/premium`,
  })
  return session.url
}

function customerIdOf(customer: string | Stripe.Customer | Stripe.DeletedCustomer | null) {
  if (!customer) return null
  return typeof customer === "string" ? customer : customer.id
}

type SubscriptionTarget = { kind: BillingKind; id: string; stripe_subscription_id: string | null }

async function findSubscriptionTarget(
  subscription: Stripe.Subscription,
  fallback?: { kind?: string | null; profileId?: string | null }
): Promise<SubscriptionTarget | null> {
  const admin = createAdminClient()
  const rawKind = subscription.metadata.kind || fallback?.kind || ""
  const kind = isBillingKind(rawKind) ? rawKind : null
  const profileId = subscription.metadata.profile_id || fallback?.profileId || ""
  if (kind && isUuid(profileId)) {
    const { data } = await admin.from(tables[kind]).select("id, stripe_subscription_id").eq("id", profileId).maybeSingle()
    if (data) return { kind, id: data.id, stripe_subscription_id: data.stripe_subscription_id }
  }

  const customer = customerIdOf(subscription.customer)
  for (const candidate of ["doctor", "facility"] as const) {
    const bySubscription = await admin
      .from(tables[candidate])
      .select("id, stripe_subscription_id")
      .eq("stripe_subscription_id", subscription.id)
      .maybeSingle()
    if (bySubscription.data) {
      return { kind: candidate, id: bySubscription.data.id, stripe_subscription_id: bySubscription.data.stripe_subscription_id }
    }
  }
  if (!customer) return null
  for (const candidate of ["doctor", "facility"] as const) {
    const byCustomer = await admin
      .from(tables[candidate])
      .select("id, stripe_subscription_id")
      .eq("stripe_customer_id", customer)
      .maybeSingle()
    if (byCustomer.data) {
      return { kind: candidate, id: byCustomer.data.id, stripe_subscription_id: byCustomer.data.stripe_subscription_id }
    }
  }
  return null
}

export async function syncStripeSubscription(
  subscription: Stripe.Subscription,
  fallback?: { kind?: string | null; profileId?: string | null }
) {
  const target = await findSubscriptionTarget(subscription, fallback)
  if (!target) return false
  if (target.stripe_subscription_id && target.stripe_subscription_id !== subscription.id && !isPremiumStatus(subscription.status)) {
    return true
  }

  const status = knownSubscriptionStatus(subscription.status)
  if (!status) throw new Error(`Непознат статус на абонамент: ${subscription.status}`)
  const active = isPremiumStatus(status)
  const admin = createAdminClient()
  const { data, error } = await admin
    .from(tables[target.kind])
    .update({
      stripe_customer_id: customerIdOf(subscription.customer),
      stripe_subscription_id: subscription.id,
      subscription_status: status,
      current_period_end: subscriptionPeriodEnd(subscription),
      plan: active ? "premium" : "free",
      is_premium: active,
    })
    .eq("id", target.id)
    .select("slug")
    .maybeSingle()
  if (error) throw error
  if (data?.slug) revalidatePath(`/${data.slug}`)
  revalidatePath("/dashboard")
  revalidatePath(`/dashboard/${target.kind}/${target.id}`)
  return true
}
