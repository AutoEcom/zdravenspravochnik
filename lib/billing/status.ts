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

export function premiumDashboardOpen(isPremium: boolean, status: string | null | undefined) {
  return isPremium || managesInPortal(status)
}

export function periodCaption(status: string | null | undefined) {
  if (status === "active" || status === "trialing") return "Следващо плащане"
  if (status === "past_due" || status === "unpaid") return "Плащането е до"
  return "Край на периода"
}

export function subscriptionNotice(status: string | null | undefined, isPremium: boolean) {
  if (status === "active" || status === "trialing") {
    return "Планът е активен. Картата и фактурите се управляват от абонамента."
  }
  if (status === "past_due") {
    return "Плащането не мина. Обновете картата от управлението на абонамента, за да запазите Premium."
  }
  if (status === "unpaid") return "Плащането е неуспешно. Отворете управлението на абонамента, за да опитате отново."
  if (status === "paused") return "Абонаментът е на пауза. Управлението е в настройките на абонамента."
  if (status === "canceled") return "Абонаментът е прекратен."
  if (status === "incomplete" || status === "incomplete_expired") return "Плащането не е завършено."
  if (isPremium) return "Premium е включен за този профил."
  return "Няма активен абонамент."
}
