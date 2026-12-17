"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"

import { LoginForm } from "@/app/(auth)/login/login-form"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export function AuthDialogButton({
  label,
  className,
  next,
  title = "Вход",
  description = "С Google, линк по имейл или парола. След входа оставате на тази страница.",
}: {
  label: string
  className?: string
  next?: string
  title?: string
  description?: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const destination = next || pathname || "/"

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <LoginForm
            next={destination}
            onAuthenticated={() => {
              setOpen(false)
              router.refresh()
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
