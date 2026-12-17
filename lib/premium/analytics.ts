import { createAdminClient } from "@/lib/supabase/admin"

function sofiaDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia" }).format(date)
}

export function viewsSinceDay(days: number) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - days)
  return sofiaDay(date)
}

export async function profileViewsLast30Days(kind: "doctor" | "facility", id: string) {
  try {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from("profile_view_days")
      .select("views")
      .eq("profile_type", kind)
      .eq("profile_id", id)
      .gte("day", viewsSinceDay(29))
    if (error) return null
    return (data ?? []).reduce((sum, row) => sum + row.views, 0)
  } catch {
    return null
  }
}
