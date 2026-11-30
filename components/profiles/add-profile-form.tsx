"use client"

import { useState } from "react"

import { submitProfileRequest } from "@/lib/profile-requests/actions"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FacilityType } from "@/types/database"

const steps = ["Вид", "Данни", "Контакт", "Подробности", "Преглед"]

const facilityTypes: { value: FacilityType; label: string }[] = [
  { value: "hospital", label: "Болница" },
  { value: "clinic", label: "Медицински център" },
  { value: "practice", label: "Практика" },
  { value: "laboratory", label: "Лаборатория" },
  { value: "pharmacy", label: "Аптека" },
  { value: "other", label: "Лечебно заведение" },
]

const fieldClass =
  "w-full rounded-2xl border border-slate-200/80 bg-white/70 px-3.5 py-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"

function labelOf(options: { slug: string; name: string }[], slug: string) {
  return options.find((item) => item.slug === slug)?.name ?? ""
}

export function AddProfileForm({
  cities,
  specialties,
}: {
  cities: { slug: string; name: string }[]
  specialties: { slug: string; name: string }[]
}) {
  const [step, setStep] = useState(0)
  const [kind, setKind] = useState<"doctor" | "facility" | "">("")
  const [name, setName] = useState("")
  const [citySlug, setCitySlug] = useState("")
  const [specialtySlug, setSpecialtySlug] = useState("")
  const [facilityType, setFacilityType] = useState<FacilityType>("clinic")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [address, setAddress] = useState("")
  const [website, setWebsite] = useState("")
  const [description, setDescription] = useState("")
  const [acceptsNhif, setAcceptsNhif] = useState(false)
  const [acceptsChildren, setAcceptsChildren] = useState(false)
  const [onlineConsultation, setOnlineConsultation] = useState(false)
  const [company, setCompany] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  function validate(current: number) {
    if (current === 0 && !kind) return "Изберете специалист или заведение."
    if (current === 1) {
      if (name.trim().length < 2) return "Въведете име."
      if (!citySlug) return "Изберете град."
      if (kind === "doctor" && !specialtySlug) return "Изберете специалност."
    }
    if (current === 2) {
      if ((phone.match(/\d/g) ?? []).length < 6) return "Въведете телефон за връзка."
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Имейлът не е валиден."
      if (website.trim() && !/^https?:\/\/\S+$/i.test(website.trim())) {
        return "Уебсайтът трябва да започва с http:// или https://."
      }
    }
    return ""
  }

  function next() {
    const message = validate(step)
    setError(message)
    if (!message) setStep((value) => Math.min(value + 1, steps.length - 1))
  }

  async function submit() {
    const message = [0, 1, 2].map(validate).find(Boolean) ?? ""
    setError(message)
    if (message || !kind) return
    setPending(true)
    const result = await submitProfileRequest({
      kind,
      name,
      citySlug,
      specialtySlug,
      facilityType,
      phone,
      email,
      address,
      website,
      description,
      acceptsNhif,
      acceptsChildren,
      onlineConsultation,
      company,
    })
    setPending(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setDone(true)
  }

  if (done) {
    return (
      <GlassCard variant="panel" className="grid gap-3">
        <h2 className="text-2xl">Заявката е приета</h2>
        <p className="leading-relaxed text-muted-foreground">
          Преглеждаме данните и ще се свържем с вас, преди профилът да се появи в справочника. Включването не става автоматично.
        </p>
      </GlassCard>
    )
  }

  const cityName = labelOf(cities, citySlug)
  const specialtyName = labelOf(specialties, specialtySlug)
  const facilityLabel = facilityTypes.find((item) => item.value === facilityType)?.label ?? ""

  return (
    <GlassCard variant="panel" className="grid gap-6">
      <ol className="grid grid-cols-5 gap-2" aria-label="Стъпки">
        {steps.map((label, index) => (
          <li key={label} className="grid gap-1">
            <span className={`h-1 rounded-full ${index <= step ? "bg-primary" : "bg-slate-200"}`} />
            <span className={`text-[11px] sm:text-xs ${index === step ? "font-medium text-foreground" : "text-muted-foreground"}`}>
              {label}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">Стъпка {step + 1} от {steps.length}</p>

      {step === 0 ? (
        <fieldset className="grid gap-3">
          <legend className="text-base font-medium">Какъв профил искате да включите?</legend>
          {(
            [
              ["doctor", "Специалист"],
              ["facility", "Заведение"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/60 px-4 py-3 text-sm font-medium">
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="size-4 accent-primary"
              />
              {label}
            </label>
          ))}
        </fieldset>
      ) : null}

      {step === 1 ? (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="profile-name">Име</Label>
            <Input id="profile-name" value={name} maxLength={200} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-city">Град</Label>
            <select id="profile-city" value={citySlug} onChange={(event) => setCitySlug(event.target.value)} className={fieldClass}>
              <option value="">Изберете</option>
              {cities.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
          {kind === "doctor" ? (
            <div className="grid gap-2">
              <Label htmlFor="profile-specialty">Специалност</Label>
              <select
                id="profile-specialty"
                value={specialtySlug}
                onChange={(event) => setSpecialtySlug(event.target.value)}
                className={fieldClass}
              >
                <option value="">Изберете</option>
                {specialties.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="profile-type">Тип заведение</Label>
              <select
                id="profile-type"
                value={facilityType}
                onChange={(event) => setFacilityType(event.target.value as FacilityType)}
                className={fieldClass}
              >
                {facilityTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="profile-phone">Телефон</Label>
              <Input id="profile-phone" value={phone} autoComplete="tel" maxLength={40} onChange={(event) => setPhone(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profile-email">Имейл</Label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                autoComplete="email"
                maxLength={160}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-address">Адрес</Label>
            <Input id="profile-address" value={address} maxLength={300} onChange={(event) => setAddress(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-website">Уебсайт</Label>
            <Input
              id="profile-website"
              value={website}
              inputMode="url"
              placeholder="https://"
              maxLength={300}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="profile-description">Описание</Label>
            <textarea
              id="profile-description"
              value={description}
              maxLength={4000}
              rows={6}
              onChange={(event) => setDescription(event.target.value)}
              className={fieldClass}
            />
            <p className="text-sm text-muted-foreground">По избор. Кратко представяне за публичния профил.</p>
          </div>
          <fieldset className="grid gap-3">
            <legend className="text-sm font-medium">Прием</legend>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={acceptsNhif} onChange={(event) => setAcceptsNhif(event.target.checked)} className="size-4 accent-primary" />
              Работи с НЗОК
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={acceptsChildren}
                onChange={(event) => setAcceptsChildren(event.target.checked)}
                className="size-4 accent-primary"
              />
              Приема деца
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={onlineConsultation}
                onChange={(event) => setOnlineConsultation(event.target.checked)}
                className="size-4 accent-primary"
              />
              Онлайн консултация
            </label>
          </fieldset>
        </div>
      ) : null}

      {step === 4 ? (
        <dl className="grid gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Вид</dt>
            <dd className="font-medium">{kind === "facility" ? "Заведение" : "Специалист"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Име</dt>
            <dd className="font-medium">{name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Град</dt>
            <dd className="font-medium">{cityName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{kind === "facility" ? "Тип" : "Специалност"}</dt>
            <dd className="font-medium">{kind === "facility" ? facilityLabel : specialtyName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Контакт</dt>
            <dd className="font-medium">{[phone, email, address, website].filter(Boolean).join(" · ")}</dd>
          </div>
          {description ? (
            <div>
              <dt className="text-muted-foreground">Описание</dt>
              <dd className="whitespace-pre-wrap">{description}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted-foreground">Отбелязано</dt>
            <dd className="font-medium">
              {[acceptsNhif ? "НЗОК" : null, acceptsChildren ? "Деца" : null, onlineConsultation ? "Онлайн" : null]
                .filter(Boolean)
                .join(", ") || "—"}
            </dd>
          </div>
        </dl>
      ) : null}

      <input
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        value={company}
        onChange={(event) => setCompany(event.target.value)}
        className="absolute -left-[9999px] h-0 w-0"
        name="company"
      />

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        {step > 0 ? (
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => { setError(""); setStep((value) => value - 1) }}>
            Назад
          </Button>
        ) : null}
        {step < steps.length - 1 ? (
          <Button type="button" className="w-full sm:w-auto" onClick={next}>
            Напред
          </Button>
        ) : (
          <Button type="button" className="w-full sm:w-auto" disabled={pending} onClick={submit}>
            {pending ? "Изпращане..." : "Изпрати заявката"}
          </Button>
        )}
      </div>
    </GlassCard>
  )
}
