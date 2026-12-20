import { AccountHeader } from "@/components/account/account-header"
import { isUserRole } from "@/lib/auth/roles"
import { getSessionProfile } from "@/lib/auth/session"

export default async function MyProfilesLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getSessionProfile()
  const role = isUserRole(profile?.role) ? profile.role : "patient"

  return (
    <div className="min-h-screen">
      {user ? <AccountHeader role={role} /> : null}
      {children}
    </div>
  )
}
