"use client"

import { useEffect, useRef, useState } from "react"
import { useActionState } from "react"
import { Camera, CircleHelp } from "lucide-react"
import { toast } from "sonner"

import { addGalleryPhoto, removeGalleryPhoto, savePremiumProfile, uploadProfilePhoto } from "@/app/dashboard/premium-actions"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { galleryPhotoMaxBytes, imageAccept, profilePhotoMaxBytes } from "@/lib/premium/media"
import type { WorkingHours } from "@/types/database"

const days: { key: keyof WorkingHours; label: string }[] = [
  { key: "monday", label: "Понеделник" },
  { key: "tuesday", label: "Вторник" },
  { key: "wednesday", label: "Сряда" },
  { key: "thursday", label: "Четвъртък" },
  { key: "friday", label: "Петък" },
  { key: "saturday", label: "Събота" },
  { key: "sunday", label: "Неделя" },
]

const fieldClass =
  "w-full rounded-2xl border border-slate-200/80 bg-white/70 px-3.5 py-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"

function Hint({ text }: { text: string }) {
  return (
    <span title={text} className="inline-flex cursor-help text-muted-foreground">
      <CircleHelp className="size-3.5" aria-hidden />
      <span className="sr-only">{text}</span>
    </span>
  )
}

export function PremiumEditor({
  kind,
  id,
  name,
  shortDescription,
  description,
  phone,
  email,
  website,
  hours,
  acceptsNhif,
  acceptsChildren,
  onlineConsultation,
  services,
  photoUrl,
  gallery,
  specialtyOptions,
  selectedSpecialties,
  metaTitle,
  metaDescription,
}: {
  kind: "doctor" | "facility"
  id: string
  name: string
  shortDescription: string
  description: string
  phone: string
  email: string
  website: string
  hours: WorkingHours
  acceptsNhif: boolean
  acceptsChildren: boolean
  onlineConsultation: boolean
  services: string[]
  photoUrl: string | null
  gallery: string[]
  specialtyOptions: { name: string; slug: string }[]
  selectedSpecialties: string[]
  metaTitle: string
  metaDescription: string
}) {
  const [saveState, saveAction, savePending] = useActionState(savePremiumProfile, null)
  const [photoState, photoAction, photoPending] = useActionState(uploadProfilePhoto, null)
  const [galleryState, galleryAction, galleryPending] = useActionState(addGalleryPhoto, null)
  const [removeState, removeAction, removePending] = useActionState(removeGalleryPhoto, null)
  const [brief, setBrief] = useState(shortDescription)
  const [serviceText, setServiceText] = useState(services.join("\n"))
  const [previewUrl, setPreviewUrl] = useState(photoUrl)
  const [picked, setPicked] = useState(selectedSpecialties)
  const [specialtyQuery, setSpecialtyQuery] = useState("")
  const photoInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const state = saveState ?? photoState ?? galleryState ?? removeState
    if (!state) return
    if (state.ok) toast.success(state.message)
    else toast.error(state.message)
  }, [saveState, photoState, galleryState, removeState])

  const previewServices = serviceText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 12)
  const specialtyNeedle = specialtyQuery.trim().toLocaleLowerCase("bg")
  const visibleSpecialties = specialtyOptions.filter((item) => !specialtyNeedle || item.name.toLocaleLowerCase("bg").includes(specialtyNeedle))

  function choosePhoto(file: File | undefined) {
    if (!file) return
    if (file.size > profilePhotoMaxBytes) {
      toast.error("Снимката на профила трябва да е до 1 MB.")
      if (photoInput.current) photoInput.current.value = ""
      return
    }
    setPreviewUrl(URL.createObjectURL(file))
    const body = new FormData()
    body.set("kind", kind)
    body.set("id", id)
    body.set("photo", file)
    photoAction(body)
  }

  function toggleSpecialty(slug: string) {
    setPicked((current) => {
      if (current.includes(slug)) return current.filter((item) => item !== slug)
      if (current.length >= 12) {
        toast.error("Изберете до 12 специалности.")
        return current
      }
      return [...current, slug]
    })
  }

  return (
    <div className="grid gap-4">
      <GlassCard variant="strong" className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="relative size-24 shrink-0">
          {previewUrl ? (
            <img src={previewUrl} alt="" className="size-24 rounded-2xl object-cover" />
          ) : (
            <div className="flex size-24 items-center justify-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground">
              {name.slice(0, 1)}
            </div>
          )}
          <button
            type="button"
            className="absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full border border-white/80 bg-white text-primary shadow-md disabled:opacity-60"
            title="Сменете снимката. JPEG, PNG или WebP, до 1 MB."
            aria-label="Сменете снимката"
            disabled={photoPending}
            onClick={() => photoInput.current?.click()}
          >
            <Camera className="size-4" aria-hidden />
          </button>
          <input
            ref={photoInput}
            type="file"
            accept={imageAccept}
            className="sr-only"
            onChange={(event) => {
              choosePhoto(event.target.files?.[0])
              event.target.value = ""
            }}
          />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-primary">Преглед преди запис</p>
          <h2 className="truncate text-lg font-semibold">{name}</h2>
          <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{brief || "Краткото представяне ще се появи тук."}</p>
          {photoPending ? <p className="mt-1 text-xs text-muted-foreground">Качване на снимката…</p> : null}
          {previewServices.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {previewServices.map((service) => (
                <li key={service} className="rounded-full bg-white/70 px-2.5 py-1 text-xs">{service}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </GlassCard>

      <GlassCard variant="panel" className="grid gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">Галерия</h2>
          <Hint text="До 6 допълнителни снимки под описанието. JPEG, PNG или WebP, до 1,5 MB." />
        </div>
        {gallery.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((url) => (
              <li key={url} className="grid gap-2">
                <img src={url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
                <form action={removeAction}>
                  <input type="hidden" name="kind" value={kind} />
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="url" value={url} />
                  <button type="submit" className="text-xs font-medium text-primary hover:underline disabled:opacity-50" disabled={removePending}>
                    Премахни
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Все още няма допълнителни снимки.</p>
        )}
        <form
          action={galleryAction}
          className="grid gap-3"
          onSubmit={(event) => {
            const file = new FormData(event.currentTarget).get("photo")
            if (file instanceof File && file.size > galleryPhotoMaxBytes) {
              event.preventDefault()
              toast.error("Снимката за галерията трябва да е до 1,5 MB.")
            }
          }}
        >
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={id} />
          <Input name="photo" type="file" accept={imageAccept} />
          <Button type="submit" variant="outline" disabled={galleryPending || gallery.length >= 6} className="w-full sm:w-auto">
            {galleryPending ? "Качване…" : "Добави в галерията"}
          </Button>
          {galleryState && !galleryState.ok ? <p className="text-sm text-danger-foreground">{galleryState.message}</p> : null}
        </form>
      </GlassCard>

      <form action={saveAction} className="grid gap-4">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <GlassCard variant="panel" className="grid gap-4">
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="short_description">Кратко представяне</Label>
              <Hint text="Екстрактът под името в профила и в картите в списъците. До 280 знака." />
            </div>
            <textarea id="short_description" name="short_description" maxLength={280} rows={3} value={brief} onChange={(event) => setBrief(event.target.value)} className={fieldClass} />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="description">{kind === "doctor" ? "Биография" : "Описание"}</Label>
              <Hint text="Пълният текст в публичния профил. Отделен е от краткото представяне." />
            </div>
            <textarea id="description" name="description" maxLength={5000} rows={8} defaultValue={description} className={fieldClass} />
          </div>
          <fieldset className="grid gap-3">
            <div className="flex items-center gap-2">
              <legend className="text-sm font-medium">Специалности</legend>
              <Hint text="Само специалностите от справочника. Така профилът влиза в правилните категории и в търсенето." />
            </div>
            {picked.map((slug) => (
              <input key={slug} type="hidden" name="specialties" value={slug} />
            ))}
            <Input
              value={specialtyQuery}
              onChange={(event) => setSpecialtyQuery(event.target.value)}
              placeholder="Търсене на специалност"
              aria-label="Търсене на специалност"
            />
            <div className="grid max-h-[min(32rem,70dvh)] gap-2 overflow-y-scroll rounded-2xl border border-slate-200/80 bg-white/60 p-3">
              {visibleSpecialties.length > 0 ? visibleSpecialties.map((item) => (
                <label key={item.slug} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={picked.includes(item.slug)}
                    onChange={() => toggleSpecialty(item.slug)}
                  />
                  {item.name}
                </label>
              )) : (
                <p className="text-sm text-muted-foreground">Няма специалност с това име.</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {specialtyOptions.length} специалности в справочника · избрани {picked.length} от 12
            </p>
          </fieldset>
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="meta_title">SEO заглавие</Label>
              <Hint text="Заглавието в търсачките. Ако е празно, се ползва името на профила. Към него се добавя „| Здравен справочник“." />
            </div>
            <Input id="meta_title" name="meta_title" maxLength={70} defaultValue={metaTitle} />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="meta_description">SEO описание</Label>
              <Hint text="Текстът под заглавието в търсачките и в структурираните данни. До 160 знака." />
            </div>
            <textarea id="meta_description" name="meta_description" maxLength={160} rows={3} defaultValue={metaDescription} className={fieldClass} />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="services">Услуги</Label>
              <Hint text="По една услуга на ред. Най-много 12." />
            </div>
            <textarea id="services" name="services" rows={5} value={serviceText} onChange={(event) => setServiceText(event.target.value)} className={fieldClass} placeholder={"Преглед\nЕхография"} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="phone">Телефон</Label>
              <Input id="phone" name="phone" defaultValue={phone} autoComplete="tel" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Имейл</Label>
              <Input id="email" name="email" type="email" defaultValue={email} autoComplete="email" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="website">Уебсайт</Label>
            <Input id="website" name="website" defaultValue={website} placeholder="https://" inputMode="url" />
          </div>
          <fieldset className="grid gap-3">
            <legend className="text-sm font-medium">Прием</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="accepts_nhif" defaultChecked={acceptsNhif} className="size-4 accent-primary" />
              НЗОК
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="accepts_children" defaultChecked={acceptsChildren} className="size-4 accent-primary" />
              Деца
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="online_consultation" defaultChecked={onlineConsultation} className="size-4 accent-primary" />
              Отбелязана онлайн консултация
            </label>
          </fieldset>
        </GlassCard>

        <GlassCard variant="panel">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Работно време</h2>
            <Hint text="Празен ден не се показва. „Затворено“ скрива часовете за този ден." />
          </div>
          <div className="mt-4 grid gap-3">
            {days.map((day) => {
              const schedule = hours[day.key]
              return (
                <div key={day.key} className="grid gap-2 rounded-xl bg-white/50 p-3 sm:grid-cols-[8rem_1fr_1fr_auto] sm:items-center">
                  <span className="text-sm font-medium">{day.label}</span>
                  <Input aria-label={`${day.label} от`} name={`${day.key}_open`} type="time" defaultValue={schedule?.open ?? ""} />
                  <Input aria-label={`${day.label} до`} name={`${day.key}_close`} type="time" defaultValue={schedule?.close ?? ""} />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name={`${day.key}_closed`} defaultChecked={schedule?.closed === true} className="size-4 accent-primary" />
                    Затворено
                  </label>
                </div>
              )
            })}
          </div>
        </GlassCard>

        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={savePending}>
          {savePending ? "Запазване…" : "Запази профила"}
        </Button>
      </form>
    </div>
  )
}
