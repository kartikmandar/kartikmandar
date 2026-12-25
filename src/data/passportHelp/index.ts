/** Content and message builders for the unlisted /passport-help page. */
import { MESSAGE, QUESTIONS, both, type Bilingual, type QuestionId } from './bilingual'
import bn from './locales/bn.json'
import en from './locales/en.json'
import gu from './locales/gu.json'
import hi from './locales/hi.json'
import it from './locales/it.json'
import ml from './locales/ml.json'
import pa from './locales/pa.json'
import ta from './locales/ta.json'
import te from './locales/te.json'

export const HELP_WHATSAPP = '393522335277'
export const HELP_WHATSAPP_LABEL = '+39 352 233 5277'
export const HELP_EMAIL = 'kartikmandarpassportseva@gmail.com'

export type HelpCopy = typeof en
export type DocumentId = keyof HelpCopy['documents']
export type ServiceId = keyof HelpCopy['services']

/** Each language is named in its own script, so people can find theirs. */
export const LANGUAGES = {
  en: { name: 'English', copy: en },
  hi: { name: 'हिन्दी', copy: hi },
  pa: { name: 'ਪੰਜਾਬੀ', copy: pa },
  bn: { name: 'বাংলা', copy: bn },
  gu: { name: 'ગુજરાતી', copy: gu },
  ml: { name: 'മലയാളം', copy: ml },
  ta: { name: 'தமிழ்', copy: ta },
  te: { name: 'తెలుగు', copy: te },
  it: { name: 'Italiano', copy: it },
} satisfies Record<string, { name: string; copy: HelpCopy }>

export type Language = keyof typeof LANGUAGES

export const isLanguage = (value: string): value is Language => Object.hasOwn(LANGUAGES, value)

export const languagePath = (language: Language) =>
  language === 'en' ? '/passport-help' : `/passport-help/${language}`

export type HelpService = { id: ServiceId; questions: QuestionId[]; documents: DocumentId[] }

const ADDRESSES: QuestionId[] = ['addressIndia', 'police', 'mobileIndia', 'addressItaly']

export const HELP_SERVICES: HelpService[] = [
  {
    id: 'renewal',
    questions: ['reason', 'name', 'birth', 'parents', 'spouse', 'changes', ...ADDRESSES, 'emergency', 'email'],
    documents: ['passport', 'permesso', 'residence', 'photo', 'policeReport', 'nameProof'],
  },
  {
    id: 'child',
    questions: ['firstOrRenewal', 'childName', 'childBirth', 'father', 'mother', ...ADDRESSES, 'emergency', 'parentEmail'],
    documents: ['parentPassports', 'childPassport', 'birthCertificate', 'residence', 'childPhoto'],
  },
  {
    id: 'pcc',
    questions: ['pccCountry', 'pccPurpose', 'name', 'birth', 'parents', 'spouse', 'work', ...ADDRESSES, 'email'],
    documents: ['passport', 'permesso', 'residence', 'photo'],
  },
  {
    id: 'surrender',
    questions: ['name', 'birth', 'parents', 'newNationality', 'citizenDate', 'spouseNationality', 'addressItaly', 'emergency', 'email'],
    documents: ['indianPassport', 'newPassport', 'decree', 'residence', 'photo'],
  },
]

/** The portal's rarer forms, listed after the common ones. */
export const OTHER_SERVICES: HelpService[] = [
  {
    id: 'emergency',
    questions: ['passportStatus', 'travel', 'name', 'birth', 'parents', 'work', ...ADDRESSES, 'emergency', 'email'],
    documents: ['nationalityProof', 'travelReason', 'ticket', 'permesso', 'italianPoliceReport', 'photo'],
  },
  {
    id: 'appointment',
    questions: ['appointmentAction', 'appointmentFor', 'name', 'birth', 'dates', 'email'],
    documents: ['applicationForm'],
  },
  {
    id: 'gep',
    questions: ['gepDate', 'name', 'birth', 'parents', 'spouse', 'work', ...ADDRESSES, 'email'],
    documents: ['passport', 'gepLetter', 'panCard', 'residence', 'photo'],
  },
  {
    id: 'identity',
    questions: ['firstOrRenewal', 'name', 'birth', 'parents', 'spouse', 'origin', 'looks', 'stayInIndia', 'work', 'visits', ...ADDRESSES, 'emergency', 'email'],
    documents: ['identityCertificate', 'registrationCertificate', 'permesso', 'residence', 'photo'],
  },
  {
    id: 'diplomatic',
    questions: ['officialType', 'name', 'birth', 'parents', 'spouse', 'organisation', 'visits', ...ADDRESSES, 'email'],
    documents: ['officialPassport', 'passport', 'photo'],
  },
]

export const ALL_SERVICES = [...HELP_SERVICES, ...OTHER_SERVICES]

const serviceName = (id: ServiceId): Bilingual => [en.services[id].title, hi.services[id].title]

export function buildServiceMessage(service: HelpService): string {
  return [
    `${both(MESSAGE.greeting)}:`,
    `*${both(serviceName(service.id))}*`,
    '',
    MESSAGE.answerIn[0],
    MESSAGE.answerIn[1],
    '',
    ...service.questions.flatMap((id, index) => [
      `${index + 1}. ${QUESTIONS[id][0]}`,
      `${QUESTIONS[id][1]}:`,
      '',
    ]),
    `${both(MESSAGE.documents)}:`,
    ...service.documents.map((id) => `- ${both([en.documents[id], hi.documents[id]])}`),
  ].join('\n')
}

export type ShortFormAnswers = {
  name: string
  phone: string
  /** Empty when they chose "something else". */
  service: ServiceId | ''
  city: string
  time: string
}

export function buildShortFormMessage(answers: ShortFormAnswers): string {
  const service: Bilingual = answers.service
    ? serviceName(answers.service)
    : [en.page.other, hi.page.other]
  const lines: [Bilingual, string][] = [
    [MESSAGE.name, answers.name],
    [MESSAGE.phone, answers.phone],
    [MESSAGE.service, both(service)],
    [MESSAGE.city, answers.city],
    [MESSAGE.time, answers.time],
  ]
  return [
    ...MESSAGE.note,
    '',
    ...lines
      .filter(([, value]) => value.trim())
      .map(([label, value]) => `${both(label)}: ${value.trim()}`),
  ].join('\n')
}

export function whatsAppUrl(message: string): string {
  return `https://wa.me/${HELP_WHATSAPP}?text=${encodeURIComponent(message)}`
}

export function mailtoUrl(subject: string, message: string): string {
  const body = message.replace(/\n/g, '\r\n')
  return `mailto:${HELP_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
