"use server"

import { revalidatePath } from "next/cache"

import { getSessionProfile } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"

export async function markProfileRequest(id: string, status: "approved" | "rejected") {
  const { user, profile } = await getSessionProfile()
  if (!user || profile?.role !== "admin") return { ok: false as const, message: "Само администратор може да обработва заявки." }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false as const, message: "Заявката не е намерена." }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from("profile_requests")
    .update({ status })
    .eq("id", id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle()
  if (error) return { ok: false as const, message: "Заявката не беше обновена. Пуснете supabase/migrations/013_profile_requests.sql." }
  if (!data) return { ok: false as const, message: "Заявката вече е обработена." }

  revalidatePath("/admin/profile-requests")
  return { ok: true as const, message: status === "approved" ? "Заявката е маркирана като обработена." : "Заявката е отхвърлена." }
}
