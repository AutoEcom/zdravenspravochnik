import { sendEmail } from "@/lib/email/send"

export async function deliverClaimCode(email: string, code: string) {
  await sendEmail({
    to: [email],
    subject: "Код за потвърждение – Здравен справочник",
    text: `Вашият код за потвърждение е ${code}. Валиден е 15 минути.`,
  })
}
