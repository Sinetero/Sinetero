import PolicyPage from '@/components/PolicyPage'

export const metadata = {
  title: 'Privacy Policy | SINETERO',
  description: 'How SINETERO collects, uses and protects your information.',
  alternates: { canonical: '/policies/privacy' },
}

const SECTIONS = [
  [
    "What we collect",
    "When you create an account or place an order we collect your name, email address, phone number, delivery address and order history. Messages sent through our contact form and newsletter sign-ups are stored too."
  ],
  [
    "How we use it",
    "We use your information to process and deliver orders, secure your account, answer your questions and, if you subscribe, send you news and offers."
  ],
  [
    "Who we share it with",
    "Only with the service providers needed to run the store, such as hosting, payment, email and delivery partners. We do not sell personal data."
  ],
  [
    "Cookies",
    "We use essential cookies and browser storage to keep you signed in and remember your cart and wishlist."
  ],
  [
    "Your rights",
    "You can ask to access, correct or delete your personal data, and you can unsubscribe from marketing emails at any time."
  ]
]

export default function PrivacyPolicyPage() {
  return <PolicyPage title="Privacy Policy" sections={SECTIONS} />
}
