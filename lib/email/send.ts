import { operator } from "@/lib/operator"

export class MailError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "MailError"
  }
}

function mailbox(value: string) {
  const wrapped = value.match(/<([^>]+)>/)
  const plain = value.match(/[^\s<]+@[^\s>]+/)
  return (wrapped?.[1] ?? plain?.[0] ?? "").trim().toLowerCase()
}

function sender() {
  const from = process.env.RESEND_FROM?.trim() ?? ""
  const address = mailbox(from)
  if (!from || !address) throw new MailError("Имейлът не беше изпратен. Липсва адрес на подателя.")
  if (address.endsWith("@resend.dev")) {
    throw new MailError("Имейлът не беше изпратен. Подателят трябва да е адрес от потвърдения домейн в Resend.")
  }
  return from.includes("<") ? from : `Здравен справочник <${from}>`
}

export function notificationInbox() {
  const configured = (process.env.CONTACT_TO_EMAIL ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item))
  return configured.length > 0 ? configured : [operator.email]
}

export async function sendEmail(input: { to: string[]; subject: string; text: string; replyTo?: string }) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) throw new MailError("Имейлът не беше изпратен. Липсва ключ за изпращане.")

  const to = input.to.map((item) => item.trim()).filter(Boolean)
  if (to.length === 0) throw new MailError("Имейлът не беше изпратен. Липсва получател.")

  let response: Response
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: sender(),
        to,
        subject: input.subject,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    })
  } catch {
    throw new MailError("Имейлът не беше изпратен. Опитайте отново.")
  }

  if (response.ok) return

  const detail = await response.text()
  console.error("resend email failed", response.status)
  if (response.status === 403 || /verify a domain|testing emails|domain is not verified/i.test(detail)) {
    throw new MailError("Имейлът не беше изпратен. Домейнът на подателя не е потвърден в Resend.")
  }
  throw new MailError("Имейлът не беше изпратен. Опитайте отново.")
}
