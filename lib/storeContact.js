// The shop's contact details, edited at /admin/settings/contact and saved in
// settings.announcements.store_contact. Shared by the website and the dashboard.
import { SITE } from './data'
import { isValidEmail } from './validation'

const text = (value) => String(value ?? '').trim()

// '+919876543210' from what was typed, '' when empty, null when unusable.
// A ten digit number is taken to be Indian.
function cleanPhone(value) {
  const typed = text(value).replace(/[\s()-]/g, '')
  if (!typed) return ''
  if (!/^\+?\d+$/.test(typed)) return null

  let digits = typed.replace(/^\+/, '')
  if (!typed.startsWith('+')) {
    digits = digits.replace(/^0(?=\d{10}$)/, '')
    if (digits.length === 10) digits = `91${digits}`
  }
  return digits.length >= 11 && digits.length <= 15 ? `+${digits}` : null
}

// Accepts a name, @name or the full profile address.
function handle(value, domain, pattern) {
  const name = text(value)
    .replace(/^(https?:\/\/)?(www\.)?/i, '')
    .replace(new RegExp(`^${domain}\\.com/`, 'i'), '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
  return !name || pattern.test(name) ? name : null
}

const short = (max) => (value) => (text(value).length <= max ? text(value) : null)

// For each field: how to tidy it, and what to say when it cannot be used.
const FIELDS = {
  email: [
    (value) => (!text(value) || isValidEmail(text(value)) ? text(value) : null),
    'Enter a correct email address.',
  ],
  phone: [cleanPhone, 'Enter a phone number with 10 digits, or with the country code.'],
  whatsapp: [
    (value) => cleanPhone(value)?.replace('+', '') ?? null,
    'Enter a WhatsApp number with 10 digits, or with the country code.',
  ],
  whatsapp_message: [short(200), 'Keep the WhatsApp message under 200 characters.'],
  instagram: [
    (value) => handle(value, 'instagram', /^[A-Za-z0-9._]{1,30}$/),
    'Enter the Instagram name, for example sinetero.',
  ],
  facebook: [
    (value) => handle(value, 'facebook', /^[A-Za-z0-9.-]{1,80}$/),
    'Enter the Facebook page name.',
  ],
  address: [short(200), 'Keep the address under 200 characters.'],
}

// Used until something is saved in the dashboard.
const DEFAULTS = {
  email: SITE.email,
  phone: SITE.phoneHref,
  whatsapp: SITE.whatsapp,
  whatsapp_message: SITE.whatsappMessage,
  instagram: SITE.instagram,
  facebook: SITE.facebook,
  address: SITE.address,
}

// Checks everything the admin sends. Returns { contact } or { error }.
export function cleanContact(input) {
  const contact = {}
  for (const [name, [tidy, problem]] of Object.entries(FIELDS)) {
    const value = tidy(input?.[name])
    if (value === null) return { error: problem }
    contact[name] = value
  }
  return { contact }
}

// What is saved (or the default), field by field. An empty field stays empty.
export function savedContact(settings) {
  const saved = settings?.announcements?.store_contact
  return Object.fromEntries(
    Object.entries(FIELDS).map(([name, [tidy]]) => {
      const value = typeof saved?.[name] === 'string' ? saved[name] : DEFAULTS[name]
      return [name, tidy(value) ?? '']
    })
  )
}

export const prettyPhone = (number) =>
  /^\+91\d{10}$/.test(number) ? `+91 ${number.slice(3, 8)} ${number.slice(8)}` : number

// The details as the website uses them. Empty values are hidden.
export function readContact(settings) {
  const contact = savedContact(settings)
  return {
    name: SITE.name,
    tagline: SITE.tagline,
    email: contact.email,
    phone: prettyPhone(contact.phone),
    phoneHref: contact.phone,
    whatsapp: contact.whatsapp,
    whatsappMessage: contact.whatsapp_message || SITE.whatsappMessage,
    instagram: contact.instagram,
    facebook: contact.facebook,
    address: contact.address,
  }
}

// WhatsApp chat when a number is set, otherwise the contact page.
export const supportLink = (site, message) =>
  site.whatsapp
    ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`
    : '/contact'
