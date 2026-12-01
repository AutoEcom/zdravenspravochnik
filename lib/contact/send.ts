import { notificationInbox, sendEmail } from "@/lib/email/send"

export type ContactKind = "partner" | "general" | "about"

export type ContactMessage = {
  kind: ContactKind
  name: string
  phone: string
  email: string
  organization: string
  budget: string
  message: string
}

const subjects: Record<ContactKind, string> = {
  partner: "[Партньор]",
  general: "[Контакт]",
  about: "[За нас]",
}

function bodyLines(input: ContactMessage) {
  const lines = [
    `Име: ${input.name}`,
    `Телефон: ${input.phone}`,
    `Имейл: ${input.email}`,
  ]
  if (input.organization) lines.push(`Организация / сайт: ${input.organization}`)
  if (input.kind === "partner" && input.budget) lines.push(`Бюджет: ${input.budget}`)
  if (input.message) lines.push(`Съобщение: ${input.message}`)
  return lines.join("\n")
}

export async function deliverContactMessage(input: ContactMessage) {
  await sendEmail({
    to: notificationInbox(),
    replyTo: input.email,
    subject: `${subjects[input.kind]} ${input.name}`,
    text: bodyLines(input),
  })
}
