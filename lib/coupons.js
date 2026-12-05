// Coupon rules, shared by the dashboard, the checkout and the server.

const CODE = /^[A-Z0-9_-]{3,30}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/
const ZONE = 'Asia/Kolkata'
const INVALID = 'Invalid or inactive coupon code.'

// 'active' means a customer can use it right now.
export function couponStatus(coupon, now = Date.now()) {
  if (!coupon.is_active) return 'off'
  if (coupon.expires_at && new Date(coupon.expires_at) < now) return 'expired'
  if (coupon.usage_limit && Number(coupon.used_count || 0) >= Number(coupon.usage_limit)) {
    return 'used'
  }
  if (coupon.starts_at && new Date(coupon.starts_at) > now) return 'scheduled'
  return 'active'
}

// Why a shopper cannot use this coupon, or null when they can.
export function couponProblem(coupon, subtotal) {
  if (!coupon) return INVALID
  const status = couponStatus(coupon)
  if (status === 'expired') return 'Coupon has expired.'
  if (status === 'used') return 'Coupon usage limit has been reached.'
  if (status !== 'active') return INVALID
  if (subtotal < Number(coupon.min_purchase || 0)) {
    return `Minimum purchase of ₹${coupon.min_purchase} required to use this coupon.`
  }
  return null
}

// A saved time as the YYYY-MM-DD an Indian calendar shows.
export const toDateInput = (value) =>
  value ? new Date(value).toLocaleDateString('en-CA', { timeZone: ZONE }) : ''

const isDay = (value) => {
  if (!DAY.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const text = (value) => String(value ?? '').trim()

// An empty box gives null; anything unreadable gives NaN.
const optionalNumber = (value) => (text(value) === '' ? null : Number(text(value)))

// Checks everything the form sends. Returns { coupon } ready to save, or { error }.
export function cleanCoupon(input) {
  const code = text(input?.code).toUpperCase()
  if (!CODE.test(code)) {
    return { error: 'The code needs 3 to 30 letters or numbers, without spaces.' }
  }

  const type = input.type
  if (type !== 'percentage' && type !== 'flat') return { error: 'Choose the discount type.' }

  const value = optionalNumber(input.value)
  const most = type === 'percentage' ? 100 : 100000
  if (!(value > 0 && value <= most)) {
    return { error: `The discount must be more than 0 and at most ${most}.` }
  }

  const minimum = optionalNumber(input.min_purchase) ?? 0
  if (!(minimum >= 0 && minimum <= 10000000)) return { error: 'Check the minimum order amount.' }

  const cap = type === 'percentage' ? optionalNumber(input.max_discount) : null
  if (cap !== null && !(cap > 0 && cap <= 100000)) {
    return { error: 'The highest discount must be more than 0.' }
  }

  const limit = optionalNumber(input.usage_limit)
  if (limit !== null && !(Number.isInteger(limit) && limit >= 1 && limit <= 1000000)) {
    return { error: 'The number of uses must be a whole number, 1 or more.' }
  }

  const starts = text(input.starts_on)
  const ends = text(input.ends_on)
  if ((starts && !isDay(starts)) || (ends && !isDay(ends))) return { error: 'Check the dates.' }
  if (starts && ends && ends < starts) {
    return { error: 'The end date is before the start date.' }
  }

  return {
    coupon: {
      code,
      type,
      value,
      min_purchase: minimum,
      max_discount: cap,
      usage_limit: limit,
      // Whole days in India: from the first minute to the last.
      starts_at: starts ? `${starts}T00:00:00+05:30` : null,
      expires_at: ends ? `${ends}T23:59:59+05:30` : null,
      is_active: input.is_active !== false,
      show_at_checkout: input.show_at_checkout === true,
    },
  }
}
