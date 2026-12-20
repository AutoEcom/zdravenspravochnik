import { premiumDashboardOpen } from "@/lib/billing/status"
import { displayName } from "@/lib/content/present"
import { createClient } from "@/lib/supabase/server"

export type ClaimedProfile = {
  id: string
  kind: "doctor" | "facility"
  slug: string
  name: string
  label: string
  isPremium: boolean
  subscriptionStatus: string | null
  editHref: string
}

export function editorHref(kind: "doctor" | "facility", id: string, isPremium: boolean, subscriptionStatus: string | null) {
  if (premiumDashboardOpen(isPremium, subscriptionStatus)) return `/dashboard/${kind}/${id}/premium`
  return `/dashboard/${kind}/${id}`
}

export async function loadClaimedProfiles(userId: string): Promise<{ profiles: ClaimedProfile[]; error: string | null }> {
  const supabase = await createClient()
  const doctorSelect = "id, slug, full_name, title, is_premium, subscription_status"
  const facilitySelect = "id, slug, name, is_premium, subscription_status"
  let [doctors, facilities] = await Promise.all([
    supabase.from("doctors").select(doctorSelect).eq("claimed_by", userId).order("full_name"),
    supabase.from("facilities").select(facilitySelect).eq("claimed_by", userId).order("name"),
  ])
  if (doctors.error || facilities.error) {
    const retry = await Promise.all([
      supabase.from("doctors").select("id, slug, full_name, title, is_premium").eq("claimed_by", userId).order("full_name"),
      supabase.from("facilities").select("id, slug, name, is_premium").eq("claimed_by", userId).order("name"),
    ])
    doctors = retry[0] as typeof doctors
    facilities = retry[1] as typeof facilities
  }

  const error = doctors.error?.message || facilities.error?.message || null
  const profiles: ClaimedProfile[] = [
    ...(doctors.data ?? []).map((row) => {
      const status = "subscription_status" in row ? (row.subscription_status as string | null) : null
      return {
        id: row.id,
        kind: "doctor" as const,
        slug: row.slug,
        name: displayName(row.title, row.full_name),
        label: "Лекар",
        isPremium: Boolean(row.is_premium),
        subscriptionStatus: status,
        editHref: editorHref("doctor", row.id, Boolean(row.is_premium), status),
      }
    }),
    ...(facilities.data ?? []).map((row) => {
      const status = "subscription_status" in row ? (row.subscription_status as string | null) : null
      return {
        id: row.id,
        kind: "facility" as const,
        slug: row.slug,
        name: row.name,
        label: "Заведение",
        isPremium: Boolean(row.is_premium),
        subscriptionStatus: status,
        editHref: editorHref("facility", row.id, Boolean(row.is_premium), status),
      }
    }),
  ]

  return { profiles, error }
}
