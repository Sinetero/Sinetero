import {
  MOBILE_HINT,
  PIN_HINT,
  isMobile,
  isPin,
  normalizeMobile,
  normalizePin,
} from './contactFields'

const clean = (value, max) => String(value ?? '').trim().slice(0, max)

// Server-side check of a checkout address. Never trust the browser's validation.
export function cleanAddress(input) {
  const address = {
    fullName: clean(input?.fullName, 80),
    email: clean(input?.email, 254),
    phone: normalizeMobile(clean(input?.phone, 20)),
    alternatePhone: normalizeMobile(clean(input?.alternatePhone, 20)),
    street: clean(input?.street, 150),
    city: clean(input?.city, 50),
    state: clean(input?.state, 50),
    zipCode: normalizePin(clean(input?.zipCode, 10)),
  }

  if (!address.fullName || !address.street || !address.city || !address.state) {
    return { error: 'Please fill out all shipping details.' }
  }
  if (!isMobile(address.phone)) return { error: `${MOBILE_HINT}.` }
  if (address.alternatePhone && !isMobile(address.alternatePhone)) {
    return { error: 'The alternate number must also have 10 digits.' }
  }
  if (!isPin(address.zipCode)) return { error: `${PIN_HINT}.` }

  return { address }
}
