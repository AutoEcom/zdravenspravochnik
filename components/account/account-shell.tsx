import { AccountHeader } from "@/components/account/account-header"
import type { UserRole } from "@/types/database"

export function AccountShell({
  role,
  eyebrow,
  title,
  children,
  wide = false,
  nav = true,
}: {
  role: UserRole
  eyebrow: string
  title: string
  children: React.ReactNode
  wide?: boolean
  nav?: boolean
}) {
  const width = wide ? "max-w-5xl" : "max-w-3xl"
  return (
    <div className={nav ? "min-h-screen" : undefined}>
      {nav ? <AccountHeader role={role} /> : null}
      <main className={`mx-auto w-full ${width} px-4 py-8`}>
        <p className="text-sm font-medium text-primary">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  )
}
