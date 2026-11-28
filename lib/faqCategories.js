// The groups shown as tabs on /faq and offered in the dashboard FAQ editor.
export const FAQ_CATEGORIES = [
  ['products', 'Products'],
  ['shipping', 'Shipping & Delivery'],
  ['orders', 'Orders & Payments'],
  ['account', 'Account & Support'],
]

export const MAX_FAQ_QUESTION = 200
export const MAX_FAQ_ANSWER = 2000

// An unknown or empty value means the question only appears under "All Questions".
export const faqCategory = (value) =>
  FAQ_CATEGORIES.some(([key]) => key === value) ? value : null
