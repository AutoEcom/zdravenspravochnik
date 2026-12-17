import type { SubscriptionStatus } from "@/types/database"

export const premiumPriceEuro = 87

const subscriptionStatuses = new Set<SubscriptionStatus>([
  "incomplete",
  "incomplete_expired",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid",
  "paused",
])

const statusLabels: Record<SubscriptionStatus, string> = {
  active: "Premium е активен",
  trialing: "Premium е в пробен период",
  past_due: "Плащането не е минало",
  canceled: "Абонаментът е прекратен",
  unpaid: "Плащането е неуспешно",
  incomplete: "Плащането не е завършено",
  incomplete_expired: "Плащането е изтекло",
  paused: "Абонаментът е на пауза",
}

export function knownSubscriptionStatus(status: string): SubscriptionStatus | null {
  if (!subscriptionStatuses.has(status as SubscriptionStatus)) return null
  return status as SubscriptionStatus
}

export function isPremiumStatus(status: string | null | undefined) {
  return status === "active" || status === "trialing"
}

export function subscriptionStatusLabel(status: string | null | undefined) {
  const known = status ? knownSubscriptionStatus(status) : null
  if (!known) return "Няма активен абонамент"
  return statusLabels[known]
}

export function managesInPortal(status: string | null | undefined) {
  return status === "active" || status === "trialing" || status === "past_due" || status === "paused" || status === "unpaid"
}
