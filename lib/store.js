// Store-wide money and region settings. Change these in one place.
export const STORE = {
  currency: 'INR', // ISO code, also sent to the payment gateway
  symbol: '₹',
  locale: 'en-IN',
  country: 'India', // default country saved with new addresses
}

export const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100

// Whole amounts show without paise: ₹1,499 and ₹1,499.50
export function formatPrice(value) {
  const amount = Number(value) || 0
  return new Intl.NumberFormat(STORE.locale, {
    style: 'currency',
    currency: STORE.currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
