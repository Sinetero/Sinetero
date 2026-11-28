// The choices in the order dropdowns, each with its colour dot.
export const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', dot: 'bg-amber-500' },
  { value: 'processing', label: 'Processing', dot: 'bg-[#2F66AD]' },
  { value: 'shipped', label: 'Shipped', dot: 'bg-ink' },
  { value: 'delivered', label: 'Delivered', dot: 'bg-emerald-500' },
  { value: 'cancelled', label: 'Cancelled', dot: 'bg-red-600' },
]

export const PAYMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Not paid', dot: 'bg-amber-500' },
  { value: 'paid', label: 'Paid', dot: 'bg-emerald-500' },
  { value: 'failed', label: 'Failed', dot: 'bg-red-600' },
  { value: 'refunded', label: 'Refunded', dot: 'bg-ink/40' },
]
