// Rules for Indian mobile numbers (10 digits) and PIN codes (6 digits).
// Used by the forms in the browser and checked again on the server.

export const MOBILE_PATTERN = '[0-9]{10}'
export const MOBILE_HINT = 'Enter a 10 digit mobile number'
export const PIN_PATTERN = '[1-9][0-9]{5}'
export const PIN_HINT = 'Enter a 6 digit PIN code'

// Drops spaces and the +91 or 0 prefix. It never shortens a wrong number, so the
// server can still reject it.
export function normalizeMobile(value) {
  const digits = String(value ?? '')
    .trim()
    .replace(/[\s()+-]/g, '')
  if (/^91\d{10}$/.test(digits)) return digits.slice(2)
  if (/^0\d{10}$/.test(digits)) return digits.slice(1)
  return digits
}

export const isMobile = (value) => /^\d{10}$/.test(value)

export const normalizePin = (value) => String(value ?? '').replace(/\s/g, '')
export const isPin = (value) => /^[1-9]\d{5}$/.test(value)

// What an input box shows while the customer types or pastes.
export const typedMobile = (value) => normalizeMobile(value).replace(/\D/g, '').slice(0, 10)
export const typedPin = (value) =>
  String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, 6)
