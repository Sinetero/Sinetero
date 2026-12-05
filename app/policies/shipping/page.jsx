import { Banknote, Gift, PackageSearch, Truck } from 'lucide-react'
import PolicyPage from '@/components/PolicyPage'
import { createClient } from '@/lib/supabase/server'
import { formatPrice } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Shipping & Delivery | SINETERO',
  description: 'How SINETERO ships and delivers your order.',
  alternates: { canonical: '/policies/shipping' },
}

const SECTIONS = [
  [
    'Processing',
    'Orders are prepared after confirmation. You will receive an email with your order number.',
  ],
  [
    'Shipping costs',
    'The delivery cost, and the order value that qualifies for free shipping, are shown in your cart and at checkout before you pay.',
  ],
  ['Tracking', 'Log in and open My Orders in your account to follow your parcel.'],
  [
    'Delays and damaged parcels',
    'If your parcel is late or arrives damaged, contact us with your order number and we will sort it out.',
  ],
]

const isAmount = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))

export default async function ShippingPolicyPage() {
  // Charges come only from the saved dashboard settings. There is no built-in
  // fallback here: a charge that cannot be read is simply not shown.
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('settings')
    .select('shipping')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('Could not read shipping settings:', error)
  const shipping = data?.shipping || {}

  const highlights = [
    isAmount(shipping.flat_rate) && [Truck, formatPrice(shipping.flat_rate), 'Delivery charge'],
    isAmount(shipping.free_threshold) && [
      Gift,
      'Free',
      `On orders above ${formatPrice(shipping.free_threshold)}`,
    ],
    Number(shipping.cod_charge) > 0 && [
      Banknote,
      formatPrice(shipping.cod_charge),
      'Extra for cash on delivery',
    ],
    [PackageSearch, 'My Orders', 'Track your parcel'],
  ].filter(Boolean)

  return (
    <PolicyPage
      title="Shipping & Delivery"
      intro="How your order is prepared, sent and tracked, and what delivery costs."
      sections={SECTIONS}
      highlights={highlights}
      image="home/orders-box.webp"
      ratio="aspect-[700/628]"
    />
  )
}
