import PolicyPage from '@/components/PolicyPage'

export const metadata = {
  title: 'Terms & Conditions | SINETERO',
  description: 'The terms for shopping on the SINETERO website.',
  alternates: { canonical: '/policies/terms' },
}

const SECTIONS = [
  [
    "Using this website",
    "By using this website you agree to these terms. Please give accurate information when creating an account or placing an order."
  ],
  [
    "Products and prices",
    "We try to show colours, details and prices accurately. Prices are in Indian Rupees (INR). If an obvious pricing error occurs we will contact you before processing the order."
  ],
  [
    "Orders and payment",
    "An order is accepted once it is confirmed. We may cancel an order if an item is unavailable or a payment cannot be verified, and any amount paid will be refunded."
  ],
  [
    "Intellectual property",
    "The SINETERO name, designs, images and text may not be copied or used without permission."
  ],
  [
    "Statutory rights",
    "Nothing in these terms limits the rights you have under consumer law."
  ]
]

export default function TermsPolicyPage() {
  return <PolicyPage title="Terms & Conditions" sections={SECTIONS} />
}
