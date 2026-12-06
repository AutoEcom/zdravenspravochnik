"use client"

import { useEffect, useRef, useState } from "react"
import { useActionState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { deleteProfile, saveProfile, type ProfileFormState } from "@/app/admin/profiles/actions"
import { buttonVariants } from "@/components/ui/button"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cleanDisplayName } from "@/lib/content/display-name"
import { slugifyTitle } from "@/lib/content/slug"
import type { FacilityType, PublishStatus, WorkingHours } from "@/types/database"

const hourDays: { key: keyof WorkingHours; label: string }[] = [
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

const facilityTypes: { value: FacilityType; label: string }[] = [
  { value: "hospital", label: "Болница" },
  { value: "clinic", label: "Медицински център" },
  { value: "practice", label: "Практика" },
  { value: "laboratory", label: "Лаборатория" },
  { value: "pharmacy", label: "Аптека" },
  { value: "other", label: "Лечебно заведение" },
]

function slugNote(source: string | null) {
  if (source === "legacy_wp") return "Адресът е от стария сайт и остава непроменен."
  if (source === "nhif") return "Адресът е от НЗОК и остава непроменен, за да не се счупят връзките."
  return "Адресът остава непроменен."
}

function sourceLabel(source: string | null) {
  if (source === "legacy_wp") return "Стар сайт"
  if (source === "nhif") return "НЗОК"
  return source || "—"
}

function restoreDraft(form: HTMLFormElement, data: FormData) {
  for (const element of form.elements) {
    if (
      !(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement)
    ) {
      continue
    }
    if (!element.name || element.type === "hidden" || element.type === "submit" || element.type === "button") continue
    if (element instanceof HTMLInputElement && (element.type === "checkbox" || element.type === "radio")) {
      element.checked = data.getAll(element.name).map(String).includes(element.value || "on")
      continue
    }
    const value = data.get(element.name)
    if (typeof value === "string") element.value = value
  }
}

function isChosen(option: { slug: string; aliases?: string[] }, selected: string[]) {
  const chosen = new Set(selected.map((slug) => slug.trim().toLocaleLowerCase("bg")))
  return [option.slug, ...(option.aliases ?? [])].some((slug) => chosen.has(slug.trim().toLocaleLowerCase("bg")))
}

function SlugChecks({
  name,
  label,
  options,
  selected,
}: {
  name: string
  label: string
  options: { slug: string; name: string; aliases?: string[] }[]
  selected: string[]
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-medium">{label}</legend>
      {options.length > 0 ? (
        <div className="grid max-h-56 gap-2 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white/50 p-3 sm:grid-cols-2">
          {options.map((option) => (
            <label key={`${name}-${option.slug}`} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name={name}
                value={option.slug}
                defaultChecked={isChosen(option, selected)}
                className="mt-0.5 size-4 accent-primary"
              />
              <span>{option.name}</span>
            </label>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Няма записи в каталога.</p>
      )}
    </fieldset>
  )
}

export function AdminProfileForm({
  mode = "edit",
  kind,
  id,
  slug,
  source,
  isClaimed,
  claimedBy,
  title,
  name,
  shortDescription,
  description,
  phone,
  email,
  website,
  photoUrl = "",
  address,
  cities,
  specialties,
  cityOptions,
  specialtyOptions,
  acceptsNhif,
  acceptsChildren,
  onlineConsultation,
  featured,
  premium,
  hours,
  status,
  facilityType,
}: {
  mode?: "create" | "edit"
  kind: "doctor" | "facility"
  id: string
  slug: string
  source: string | null
  isClaimed: boolean
  claimedBy: string | null
  title: string
  name: string
  shortDescription: string
  description: string
  phone: string
  email: string
  website: string
  photoUrl?: string
  address: string
  cities: string[]
  specialties: string[]
  cityOptions: { slug: string; name: string; aliases?: string[] }[]
  specialtyOptions: { slug: string; name: string; aliases?: string[] }[]
  acceptsNhif: boolean
  acceptsChildren: boolean
  onlineConsultation: boolean
  featured: boolean
  premium: boolean
  hours: WorkingHours
  status: PublishStatus
  facilityType: FacilityType
}) {
  const [state, action, pending] = useActionState(saveProfile, null as ProfileFormState)
  const [deleteState, deleteAction, deletePending] = useActionState(deleteProfile, null as ProfileFormState)
  const [nameValue, setNameValue] = useState(name)
  const [slugValue, setSlugValue] = useState(slug)
  const [slugTouched, setSlugTouched] = useState(mode === "edit")
  const intentRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const draftRef = useRef<FormData | null>(null)
  const creating = mode === "create"

  useEffect(() => {
    if (!state || state.ok) return
    const form = formRef.current
    const draft = draftRef.current
    if (!form || !draft) return
    const frame = requestAnimationFrame(() => restoreDraft(form, draft))
    return () => cancelAnimationFrame(frame)
  }, [state])

  useEffect(() => {
    if (!state) return
    if (state.ok) toast.success(state.message)
    else toast.error(state.message)
  }, [state])

  useEffect(() => {
    if (!deleteState) return
    if (deleteState.ok) toast.success(deleteState.message)
    else toast.error(deleteState.message)
  }, [deleteState])

  return (
    <>
    <form
      ref={formRef}
      action={action}
      className="grid gap-4"
      onSubmit={(event) => {
        draftRef.current = new FormData(event.currentTarget)
      }}
      onReset={(event) => {
        event.preventDefault()
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="mode" value={creating ? "create" : "edit"} />
      <input ref={intentRef} type="hidden" name="intent" defaultValue={creating ? "create" : "save"} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/admin/profiles" className="text-sm text-primary underline-offset-4 hover:underline">
          Към профилите
        </Link>
        {status === "published" ? (
          <Link
            href={`/${encodeURIComponent(slug)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}
          >
            Преглед
          </Link>
        ) : null}
      </div>

      <GlassCard variant="panel" className="grid gap-4">
        {kind === "doctor" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="title">Титла</Label>
              <Input id="title" name="title" defaultValue={title} maxLength={120} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="name">Име</Label>
              <Input
                id="name"
                name="name"
                defaultValue={name}
                maxLength={200}
                required
                onChange={(event) => {
                  if (creating && !slugTouched) setSlugValue(slugifyTitle(event.target.value, 160))
                }}
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="name">Име</Label>
            <Input
              id="name"
              name="name"
              value={nameValue}
              maxLength={200}
              required
              onChange={(event) => {
                const next = event.target.value
                setNameValue(next)
                if (creating && !slugTouched) setSlugValue(slugifyTitle(next, 160))
              }}
            />
            <p className="text-sm text-muted-foreground">На сайта: {cleanDisplayName(nameValue) || "—"}</p>
          </div>
        )}

        {kind === "facility" ? (
          <div className="grid gap-2">
            <Label htmlFor="facility_type">Тип</Label>
            <select id="facility_type" name="facility_type" defaultValue={facilityType} className={fieldClass}>
              {facilityTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {creating ? (
          <div className="grid gap-2">
            <Label htmlFor="slug">Адрес</Label>
            <Input
              id="slug"
              name="slug"
              value={slugValue}
              maxLength={160}
              required
              onChange={(event) => {
                setSlugTouched(true)
                setSlugValue(slugifyTitle(event.target.value, 160))
              }}
            />
            <p className="text-sm text-muted-foreground">/{slugValue || "adres"}</p>
          </div>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="saved-slug">Адрес</Label>
            <Input id="saved-slug" value={slug} readOnly onChange={() => undefined} />
            <p className="text-sm text-muted-foreground">/{slug}</p>
          </div>
        )}

        <div className="grid gap-2">
          <Label htmlFor="short_description">Кратко описание</Label>
          <textarea
            id="short_description"
            name="short_description"
            maxLength={600}
            rows={3}
            defaultValue={shortDescription}
            className={fieldClass}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="description">Описание</Label>
          <textarea
            id="description"
            name="description"
            maxLength={20000}
            rows={8}
            defaultValue={description}
            className={fieldClass}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="phone">Телефон</Label>
            <Input id="phone" name="phone" defaultValue={phone} autoComplete="tel" maxLength={40} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Имейл</Label>
            <Input id="email" name="email" type="email" defaultValue={email} autoComplete="email" maxLength={160} />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="website">Уебсайт</Label>
          <Input id="website" name="website" defaultValue={website} placeholder="https://" inputMode="url" maxLength={300} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="photo_url">Снимка (URL)</Label>
          <Input id="photo_url" name="photo_url" type="url" inputMode="url" defaultValue={photoUrl} placeholder="https://" maxLength={500} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="address">Адрес</Label>
          <Input id="address" name="address" defaultValue={address} maxLength={300} />
        </div>
        <SlugChecks name="cities" label="Градове" options={cityOptions} selected={cities} />
        <SlugChecks name="specialties" label="Специалности" options={specialtyOptions} selected={specialties} />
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
            <input
              type="checkbox"
              name="online_consultation"
              defaultChecked={onlineConsultation}
              className="size-4 accent-primary"
            />
            Онлайн консултация
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_featured" defaultChecked={featured} className="size-4 accent-primary" />
            Препоръчан
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_premium" defaultChecked={premium} className="size-4 accent-primary" />
            Премиум
          </label>
        </fieldset>
        <div className="grid gap-2">
          <Label htmlFor="status">Статус</Label>
          <select id="status" name="status" defaultValue={status} className={fieldClass}>
            <option value="published">Публикуван</option>
            <option value="draft">Чернова</option>
            <option value="archived">Архив</option>
          </select>
          <p className="text-sm text-muted-foreground">Архивът скрива профила от справочника. Записът остава тук.</p>
        </div>
      </GlassCard>

      <GlassCard variant="panel">
        <h2 className="text-lg font-semibold">Работно време</h2>
        <div className="mt-4 grid gap-3">
          {hourDays.map((day) => {
            const schedule = hours[day.key]
            return (
              <div key={day.key} className="grid gap-2 rounded-xl bg-white/50 p-3 sm:grid-cols-[8rem_1fr_1fr_auto] sm:items-center">
                <span className="text-sm font-medium">{day.label}</span>
                <Input aria-label={`${day.label} от`} name={`${day.key}_open`} type="time" defaultValue={schedule?.open ?? ""} />
                <Input aria-label={`${day.label} до`} name={`${day.key}_close`} type="time" defaultValue={schedule?.close ?? ""} />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={`${day.key}_closed`}
                    defaultChecked={schedule?.closed === true}
                    className="size-4 accent-primary"
                  />
                  Затворено
                </label>
              </div>
            )
          })}
        </div>
      </GlassCard>

      {creating ? null : (
      <GlassCard variant="panel" className="grid gap-2 text-sm">
        <p>
          <span className="text-muted-foreground">Адрес: </span>
          <span className="font-medium">/{slug}</span>
        </p>
        <p className={source === "nhif" ? "text-amber-800" : "text-muted-foreground"}>{slugNote(source)}</p>
        <p>
          <span className="text-muted-foreground">Източник: </span>
          {sourceLabel(source)}
        </p>
        <p>
          <span className="text-muted-foreground">Зает профил: </span>
          {isClaimed ? "да" : "не"}
        </p>
        <p className="break-all">
          <span className="text-muted-foreground">Зает от: </span>
          {claimedBy || "—"}
        </p>
      </GlassCard>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="submit"
          size="lg"
          className="w-full sm:w-auto"
          disabled={pending || deletePending}
          onClick={() => {
            if (intentRef.current) intentRef.current.value = creating ? "create" : "save"
          }}
        >
          {pending ? "Запис..." : creating ? "Създай профил" : "Запази"}
        </Button>
        {!creating && status !== "archived" ? (
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
            disabled={pending || deletePending}
            onClick={() => {
              if (intentRef.current) intentRef.current.value = "archive"
            }}
          >
            Архивирай
          </Button>
        ) : null}
      </div>
    </form>

    {creating ? null : (
      <form action={deleteAction} className="grid gap-3 rounded-2xl border border-danger/20 bg-white/70 p-4">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <p className="text-sm font-medium">Изтриване</p>
        <p className="text-sm text-muted-foreground">
          Профилът се маха от справочника заедно с отзивите и заявките за заемане. Архивът само го скрива.
        </p>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="confirm_delete" value="yes" required className="mt-0.5 size-4 accent-primary" />
          Потвърждавам, че профилът се изтрива завинаги
        </label>
        <Button type="submit" variant="destructive" size="lg" className="w-full sm:w-auto" disabled={pending || deletePending}>
          {deletePending ? "Изтриване..." : "Изтрий профила"}
        </Button>
      </form>
    )}
    </>
  )
}
