'use client'

import type { FormEvent } from 'react'

import {
  buildShortFormMessage,
  mailtoUrl,
  whatsAppUrl,
  type HelpCopy,
  type ServiceId,
} from '@/data/passportHelp'

const FIELD =
  'mt-1.5 block min-h-12 w-full rounded-sm border border-foreground/40 bg-card px-3 text-base text-foreground'

type Props = { copy: HelpCopy['page']; services: { id: ServiceId; title: string }[] }

/** Turns the answers into a ready-to-send message. Nothing is stored or sent to a server. */
export function ShortForm({ copy, services }: Props) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const answer = (name: string) => String(data.get(name) ?? '')
    const message = buildShortFormMessage({
      name: answer('name'),
      phone: answer('phone'),
      service: services.find(({ id }) => id === answer('service'))?.id ?? '',
      city: answer('city'),
      time: answer('time'),
    })
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    if (submitter?.value === 'email') {
      window.location.href = mailtoUrl('Help with a passport form', message)
    } else {
      window.open(whatsAppUrl(message), '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
      <label className="text-sm text-foreground">
        {copy.name}
        <input className={FIELD} name="name" autoComplete="name" required />
      </label>
      <label className="text-sm text-foreground">
        {copy.phone}
        <input className={FIELD} name="phone" type="tel" autoComplete="tel" required />
      </label>
      <label className="text-sm text-foreground">
        {copy.service}
        <select className={FIELD} name="service" required defaultValue="">
          <option value="" disabled>
            {copy.choose}
          </option>
          {services.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
          <option value="other">{copy.other}</option>
        </select>
      </label>
      <label className="text-sm text-foreground">
        {copy.city}
        <input className={FIELD} name="city" autoComplete="address-level2" />
      </label>
      <label className="text-sm text-foreground sm:col-span-2">
        {copy.time}
        <input className={FIELD} name="time" placeholder={copy.timeExample} />
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row">
        <button
          type="submit"
          value="whatsapp"
          className="min-h-12 rounded-sm bg-primary px-5 py-2 font-medium text-primary-foreground transition-colors hover:bg-ember"
        >
          {copy.sendWhatsApp}
        </button>
        <button
          type="submit"
          value="email"
          className="min-h-12 rounded-sm border border-border px-5 py-2 text-foreground transition-colors hover:border-ember hover:text-ember"
        >
          {copy.sendEmail}
        </button>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-2">{copy.sendHint}</p>
    </form>
  )
}
