import { formatBgDate } from "@/lib/content/present"
import { displayName } from "@/lib/content/present"
import { periodCaption, premiumPriceEuro, subscriptionStatusLabel } from "@/lib/billing/status"
import { getStripe, stripeConfigured, subscriptionPeriodEnd } from "@/lib/billing/stripe"
import { createClient } from "@/lib/supabase/server"

export type AccountBill = {
  kind: "doctor" | "facility"
  id: string
  name: string
  plan: string
  status: string
  price: string | null
  paid: string | null
  periodCaption: string
  period: string | null
  portal: boolean
  note: string | null
}

function money(cents: number | null | undefined, currency = "eur") {
  if (cents == null) return null
  try {
    return new Intl.NumberFormat("bg-BG", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100)
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`
  }
}

type OwnedRow = {
  id: string
  plan: string | null
  is_premium: boolean
  subscription_status: string | null
  current_period_end: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
}

async function liveBill(row: OwnedRow, base: AccountBill): Promise<AccountBill> {
  if (!stripeConfigured() || !row.stripe_subscription_id) {
    const paidProfile = row.is_premium || Boolean(row.stripe_customer_id) || Boolean(row.stripe_subscription_id)
    return {
      ...base,
      note: !stripeConfigured() && paidProfile
        ? "Плащанията още не са включени."
        : row.is_premium && !row.stripe_subscription_id
          ? "Premium е включен без абонамент в Stripe."
          : null,
    }
  }

  try {
    const subscription = await getStripe().subscriptions.retrieve(row.stripe_subscription_id, {
      expand: ["latest_invoice", "items.data.price"],
    })
    const price = subscription.items.data[0]?.price
    const invoice = subscription.latest_invoice
    const paid = invoice && typeof invoice !== "string" && invoice.status === "paid" ? money(invoice.amount_paid, invoice.currency) : null
    const period = subscriptionPeriodEnd(subscription)
    return {
      ...base,
      status: subscriptionStatusLabel(subscription.status),
      price: money(price?.unit_amount, price?.currency) ?? base.price,
      paid,
      periodCaption: periodCaption(subscription.status),
      period: period ? formatBgDate(period) : base.period,
      portal: Boolean(row.stripe_customer_id),
      note: null,
    }
  } catch {
    return { ...base, note: "Stripe не върна абонамента. Показани са последните записани данни." }
  }
}

export async function loadAccountBilling(userId: string): Promise<{ bills: AccountBill[] } | { error: string }> {
  const supabase = await createClient()
  const [doctors, facilities] = await Promise.all([
    supabase
      .from("doctors")
      .select("id, full_name, title, plan, is_premium, subscription_status, current_period_end, stripe_customer_id, stripe_subscription_id")
      .eq("claimed_by", userId)
      .order("full_name"),
    supabase
      .from("facilities")
      .select("id, name, plan, is_premium, subscription_status, current_period_end, stripe_customer_id, stripe_subscription_id")
      .eq("claimed_by", userId)
      .order("name"),
  ])
  if (doctors.error || facilities.error) {
    return { error: "Абонаментите не можаха да се заредят. Ако миграциите за Premium не са пуснати, пуснете 014, 015 и 016." }
  }

  const rows = [
    ...(doctors.data ?? []).map((row) => ({
      kind: "doctor" as const,
      name: displayName(row.title, row.full_name),
      row,
    })),
    ...(facilities.data ?? []).map((row) => ({
      kind: "facility" as const,
      name: row.name,
      row,
    })),
  ]

  const bills = await Promise.all(rows.map(async ({ kind, name, row }) => {
    const premium = row.is_premium || row.plan === "premium" || Boolean(row.stripe_subscription_id)
    const base: AccountBill = {
      kind,
      id: row.id,
      name,
      plan: premium ? `Premium · ${premiumPriceEuro} € / година` : "Безплатен",
      status: row.subscription_status ? subscriptionStatusLabel(row.subscription_status) : row.is_premium ? "Premium е включен" : "Няма активен абонамент",
      price: premium ? money(premiumPriceEuro * 100) : null,
      paid: null,
      periodCaption: periodCaption(row.subscription_status),
      period: row.current_period_end ? formatBgDate(row.current_period_end) : null,
      portal: Boolean(row.stripe_customer_id),
      note: null,
    }
    return liveBill(row, base)
  }))

  return { bills }
}
