import { describe, expect, it } from 'vitest'
import {
  ALL_SERVICES,
  LANGUAGES,
  buildServiceMessage,
  buildShortFormMessage,
  isLanguage,
  languagePath,
  mailtoUrl,
  whatsAppUrl,
} from '../passportHelp'
import { QUESTIONS } from '../passportHelp/bilingual'

function flatten(value: unknown, path = ''): [string, string][] {
  return typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, child]) => flatten(child, `${path}.${key}`))
    : [[path, String(value)]]
}

const SCRIPTS: Partial<Record<string, RegExp>> = {
  hi: /\p{Script=Devanagari}/u,
  pa: /\p{Script=Gurmukhi}/u,
  bn: /\p{Script=Bengali}/u,
  gu: /\p{Script=Gujarati}/u,
  ml: /\p{Script=Malayalam}/u,
  ta: /\p{Script=Tamil}/u,
  te: /\p{Script=Telugu}/u,
}

describe('languages', () => {
  const english = flatten(LANGUAGES.en.copy).map(([path]) => path)

  it.each(Object.entries(LANGUAGES))('%s has every text, in its own script', (code, { copy }) => {
    const texts = flatten(copy)
    expect(texts.map(([path]) => path)).toEqual(english)
    const own = SCRIPTS[code]
    const others = Object.entries(SCRIPTS).filter(([other]) => other !== code)
    for (const [path, text] of texts) {
      expect(text.trim(), path).not.toBe('')
      if (own) expect(text, path).toMatch(own)
      for (const [, script] of others) expect(text, path).not.toMatch(script!)
    }
    expect(copy.page.price).toContain('€10')
  })

  it('only accepts known languages', () => {
    expect(isLanguage('pa')).toBe(true)
    expect(isLanguage('toString')).toBe(false)
    expect(languagePath('en')).toBe('/passport-help')
    expect(languagePath('pa')).toBe('/passport-help/pa')
  })
})

describe('messages', () => {
  it('offers every service exactly once', () => {
    const ids = ALL_SERVICES.map(({ id }) => id)
    expect([...ids].sort()).toEqual(Object.keys(LANGUAGES.en.copy.services).sort())
  })

  it.each(ALL_SERVICES)('$id asks everything in English and Hindi', (service) => {
    const message = buildServiceMessage(service)
    const url = new URL(whatsAppUrl(message))
    expect(url.searchParams.get('text')).toBe(message)
    // wa.me still answered at 14,000 characters when checked in December 2026.
    expect(url.href.length).toBeLessThan(12000)
    service.questions.forEach((id, index) => {
      expect(message).toContain(`${index + 1}. ${QUESTIONS[id][0]}\n${QUESTIONS[id][1]}:`)
      expect(QUESTIONS[id][1]).toMatch(SCRIPTS.hi!)
    })
  })

  it('leaves out short-form answers that were left blank', () => {
    const message = buildShortFormMessage({
      name: ' Asha ',
      phone: '',
      service: 'pcc',
      city: 'Catania',
      time: ' ',
    })
    expect(message).toContain('Name / नाम: Asha\nHelp with')
    expect(message).toContain('Police clearance (PCC) /')
    expect(message).not.toMatch(/Phone|Good time/)
  })

  it('names "something else" when no service fits', () => {
    const message = buildShortFormMessage({ name: 'A', phone: '1', service: '', city: '', time: '' })
    expect(message).toContain('Something else / कुछ और')
  })

  it('encodes ampersands and line breaks in emails', () => {
    expect(mailtoUrl('Help & info', 'One & two\nThree')).toMatch(
      /\?subject=Help%20%26%20info&body=One%20%26%20two%0D%0AThree$/,
    )
  })
})
