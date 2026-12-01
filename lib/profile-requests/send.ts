import { notificationInbox, sendEmail } from "@/lib/email/send"

export type ProfileRequestMail = {
  kind: "doctor" | "facility"
  name: string
  city: string
  specialty: string
  facilityType: string
  phone: string
  email: string
  address: string
  website: string
  description: string
  acceptsNhif: boolean
  acceptsChildren: boolean
  onlineConsultation: boolean
}

function line(label: string, value: string) {
  return value ? `${label}: ${value}` : null
}

export async function deliverProfileRequest(input: ProfileRequestMail) {
  const text = [
    line("Вид", input.kind === "doctor" ? "Специалист" : "Заведение"),
    line("Име", input.name),
    line("Град", input.city),
    input.kind === "doctor" ? line("Специалност", input.specialty) : line("Тип", input.facilityType),
    line("Телефон", input.phone),
    line("Имейл", input.email),
    line("Адрес", input.address),
    line("Уебсайт", input.website),
    line("НЗОК", input.acceptsNhif ? "да" : "не"),
    line("Деца", input.acceptsChildren ? "да" : "не"),
    line("Онлайн", input.onlineConsultation ? "да" : "не"),
    input.description ? `Описание:\n${input.description}` : null,
  ]
    .filter(Boolean)
    .join("\n")

  await sendEmail({
    to: notificationInbox(),
    replyTo: input.email,
    subject: `[Профил] ${input.name}`,
    text,
  })
}
