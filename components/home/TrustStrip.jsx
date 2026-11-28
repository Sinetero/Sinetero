import { Award, CreditCard, Truck, PackageSearch } from 'lucide-react'
import { formatPrice } from '@/lib/store'

const ICONS = [Truck, Award, CreditCard, PackageSearch]

// White card that overlaps the bottom of the hero. An empty text under the first
// and third points shows the live free shipping amount and payment options.
export default function TrustStrip({ items: points, freeShippingFrom, onlinePayments }) {
  const live = {
    0: `On orders above ${formatPrice(freeShippingFrom)}`,
    2: onlinePayments ? 'Multiple payment options' : 'Cash on delivery available',
  }
  const items = points.map((point, i) => [ICONS[i], point.title, point.detail || live[i]])

  return (
    <div className="relative z-10 mx-auto max-w-wrap bg-ink px-3 pb-5 md:-mt-10 md:bg-transparent md:px-10 md:pb-0 lg:px-16 xl:px-24">
      <ul className="grid grid-cols-4 divide-x divide-border rounded-2xl border border-border/60 bg-white px-1 py-4 shadow-soft md:grid-cols-2 md:gap-y-5 md:divide-x-0 md:px-3 md:py-5 lg:grid-cols-4 lg:divide-x lg:px-4">
        {items.map(([Icon, title, detail], i) => (
          <li
            key={i}
            className="flex flex-col items-center gap-2 px-1 text-center md:flex-row md:gap-5 md:px-2 md:text-left lg:justify-center"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF3D1] md:h-auto md:w-auto md:bg-transparent">
              <Icon className="h-6 w-6 text-gold-bright md:h-10 md:w-10" strokeWidth={1.6} />
            </span>
            <span>
              <span className="block text-xs font-extrabold leading-snug text-ink md:text-lg">
                {title}
              </span>
              <span className="mt-0.5 hidden text-base leading-snug text-muted md:block">
                {detail}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
