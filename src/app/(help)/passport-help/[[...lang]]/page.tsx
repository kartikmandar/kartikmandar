import type { Metadata } from 'next'
import { ArrowUpRight, FileDown } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  ALL_SERVICES,
  HELP_EMAIL,
  HELP_SERVICES,
  HELP_WHATSAPP,
  HELP_WHATSAPP_LABEL,
  LANGUAGES,
  OTHER_SERVICES,
  buildServiceMessage,
  isLanguage,
  languagePath,
  whatsAppUrl,
  type HelpCopy,
  type HelpService,
  type Language,
} from '@/data/passportHelp'
import { cn } from '@/utilities/ui'
import { ShortForm } from './ShortForm.client'

type Props = { params: Promise<{ lang?: string[] }> }

const ALL_LANGUAGES = Object.keys(LANGUAGES) as Language[]

export const dynamicParams = false

export function generateStaticParams() {
  return ALL_LANGUAGES.map((language) => ({ lang: language === 'en' ? [] : [language] }))
}

async function readLanguage({ params }: Props): Promise<Language> {
  const { lang = [] } = await params
  const language = lang[0] ?? 'en'
  if (!isLanguage(language)) notFound()
  return language
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page } = LANGUAGES[await readLanguage(props)].copy
  return { title: `${page.title} | Kartik Mandar`, description: page.intro }
}

const LINK =
  'break-words text-foreground underline decoration-ember underline-offset-4 transition-colors hover:text-ember'

function ServiceList({
  services,
  copy,
  titleClass,
}: {
  services: HelpService[]
  copy: HelpCopy
  titleClass: string
}) {
  return (
    <ul className="mt-6 border-b border-border">
      {services.map((service) => {
        const { title, summary } = copy.services[service.id]
        return (
          <li key={service.id} className="border-t border-border py-6">
            <h3 className={titleClass}>{title}</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">{summary}</p>
            <a
              href={whatsAppUrl(buildServiceMessage(service))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${copy.page.start}: ${title}`}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-primary px-5 py-2 text-center font-medium text-primary-foreground transition-colors hover:bg-ember sm:w-auto"
            >
              {copy.page.start}
              <ArrowUpRight aria-hidden className="size-4 shrink-0" />
            </a>
            <details className="mt-3">
              <summary className="w-fit cursor-pointer py-2 text-sm text-foreground hover:text-ember">
                {copy.page.documents}
              </summary>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
                {service.documents.map((id) => (
                  <li key={id}>{copy.documents[id]}</li>
                ))}
              </ul>
            </details>
          </li>
        )
      })}
    </ul>
  )
}

export default async function PassportHelpPage(props: Props) {
  const language = await readLanguage(props)
  const { copy } = LANGUAGES[language]
  const { page, services } = copy

  // The display serif only covers Latin, and Indian scripts need room above and below the line.
  const latin = language === 'en' || language === 'it'
  const heading = (size: string) =>
    cn('text-foreground', size, latin ? 'font-display' : 'font-semibold leading-snug')
  const h2 = heading(latin ? 'text-display-md' : 'text-2xl')
  const shared = { copy, titleClass: heading(latin ? 'text-2xl' : 'text-xl') }

  return (
    <main lang={language} className="mx-auto w-full max-w-2xl px-5 pb-20 pt-8 sm:pt-12">
      <nav aria-label="Language">
        <ul className="flex flex-wrap gap-x-1 gap-y-1">
          {ALL_LANGUAGES.map((code) => (
            <li key={code}>
              <Link
                href={languagePath(code)}
                lang={code}
                aria-current={code === language ? 'page' : undefined}
                className="flex min-h-11 items-center rounded-sm px-3 text-sm text-muted-foreground transition-colors hover:text-ember aria-[current=page]:bg-secondary aria-[current=page]:text-foreground"
              >
                {LANGUAGES[code].name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <header className="mt-10">
        <h1 className={cn('text-balance', heading(latin ? 'text-display-lg' : 'text-3xl sm:text-4xl'))}>
          {page.title}
        </h1>
        <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
          {page.intro}
        </p>
        <p className="mt-4 text-pretty leading-relaxed text-foreground">{page.price}</p>
        <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
          {page.disclaimer}
        </p>
      </header>

      <section aria-labelledby="services" className="mt-14">
        <h2 id="services" className={h2}>
          {page.needHeading}
        </h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{page.needIntro}</p>
        <ServiceList services={HELP_SERVICES} {...shared} />
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{page.inPerson}</p>
      </section>

      <section aria-labelledby="other-forms" className="mt-14">
        <h2 id="other-forms" className={h2}>
          {page.otherFormsHeading}
        </h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{page.otherFormsIntro}</p>
        <ServiceList services={OTHER_SERVICES} {...shared} />
      </section>

      <section aria-labelledby="short-form" className="mt-14">
        <h2 id="short-form" className={h2}>
          {page.noteHeading}
        </h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{page.noteIntro}</p>
        <ShortForm
          copy={page}
          services={ALL_SERVICES.map(({ id }) => ({ id, title: services[id].title }))}
        />
      </section>

      <section aria-labelledby="paper" className="mt-14">
        <h2 id="paper" className={h2}>
          {page.paperHeading}
        </h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{page.paperIntro}</p>
        <a
          href="/passport-help/details-form.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-sm border border-border px-5 py-2 text-foreground transition-colors hover:border-ember hover:text-ember"
        >
          <FileDown aria-hidden className="size-4 shrink-0" />
          {page.paperLink}
        </a>
      </section>

      <section aria-labelledby="privacy" className="mt-14">
        <h2 id="privacy" className={h2}>
          {page.privacyHeading}
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
          {page.privacy.map((promise) => (
            <li key={promise}>{promise}</li>
          ))}
        </ul>
      </section>

      <footer className="mt-14 border-t border-border pt-6 leading-relaxed text-muted-foreground">
        <p>
          WhatsApp:{' '}
          <a className={LINK} href={`https://wa.me/${HELP_WHATSAPP}`}>
            {HELP_WHATSAPP_LABEL}
          </a>
        </p>
        <p className="mt-1">
          {page.email}:{' '}
          <a className={LINK} href={`mailto:${HELP_EMAIL}`}>
            {HELP_EMAIL}
          </a>
        </p>
      </footer>
    </main>
  )
}
