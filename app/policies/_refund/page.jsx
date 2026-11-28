import PolicyPage from '@/components/PolicyPage'

export const metadata = { title: "Returns & Exchanges | SINETERO" }

const SECTIONS = [
  [
    "Return window",
    "You may request a return or exchange within 14 days of delivery."
  ],
  [
    "Condition",
    "Items must be unworn, unwashed and returned with their original tags and packaging."
  ],
  [
    "How to start",
    "Contact us with your order number and the item you want to return. We will send you the next steps."
  ],
  [
    "Refunds",
    "Approved refunds are issued to the original payment method after the returned item has been checked."
  ],
  [
    "Faulty items",
    "If an item is faulty or not what you ordered, tell us as soon as possible. We will replace or refund it."
  ]
]

export default function RefundPolicyPage() {
  return <PolicyPage title="Returns & Exchanges" sections={SECTIONS} />
}
