'use client'

import { useState, useTransition } from 'react'
import { BadgePercent, Check, Gift, HandCoins, Loader2, Save, Truck } from 'lucide-react'
import { updateShippingSettings } from '@/actions/admin/shipping'
import { formatPrice } from '@/lib/store'

// name, saved key, label, help text, icon, sign, highest allowed value
const FIELDS = [
  ['flatRate', 'flat_rate', 'Delivery Charge', 'Added to orders that are not free.', Truck, '₹', 100000],
  ['freeThreshold', 'free_threshold', 'Free Shipping Above', 'Orders of this value or more ship free.', Gift, '₹', 1000000],
  ['codCharge', 'cod_charge', 'Cash on Delivery Charge', 'Extra amount for paying at the door.', HandCoins, '₹', 100000],
  ['onlineDiscount', 'online_discount', 'Online Payment Discount', 'Used when online payment is switched on.', BadgePercent, '%', 100],
]

const toText = (shipping) =>
  Object.fromEntries(FIELDS.map(([name, key]) => [name, String(shipping[key] ?? 0)]))

export default function ShippingForm({ initialShipping }) {
  const [saved, setSaved] = useState(() => toText(initialShipping))
  const [values, setValues] = useState(saved)
  const [message, setMessage] = useState(null)
  const [pending, startTransition] = useTransition()

  const changed = FIELDS.some(([name]) => values[name] !== saved[name])
  const number = (name) => Number(values[name]) || 0

  const handleSubmit = (e) => {
    e.preventDefault()
    setMessage(null)

    if (FIELDS.some(([name]) => values[name].trim() === '')) {
      setMessage({ ok: false, text: 'Please fill in every box.' })
      return
    }

    const sent = values
    startTransition(async () => {
      try {
        const res = await updateShippingSettings(
          number('flatRate'),
          number('freeThreshold'),
          number('codCharge'),
          number('onlineDiscount')
        )
        if (res.error) {
          setMessage({ ok: false, text: res.error })
          return
        }
        setSaved(sent)
        setMessage({ ok: true, text: 'Charges updated successfully!' })
      } catch {
        setMessage({ ok: false, text: 'Could not save the charges. Please try again.' })
      }
    })
  }

  // What a customer pays, following the numbers typed below.
  const preview = [
    [
      Truck,
      number('freeThreshold') > 0 ? formatPrice(number('flatRate')) : 'Free',
      number('freeThreshold') > 0
        ? `Delivery below ${formatPrice(number('freeThreshold'))}`
        : 'Delivery on every order',
    ],
    [
      Gift,
      'Free',
      number('freeThreshold') > 0
        ? `From ${formatPrice(number('freeThreshold'))} upwards`
        : 'No minimum order',
    ],
    [HandCoins, formatPrice(number('codCharge')), 'Extra on cash on delivery'],
    [BadgePercent, `${number('onlineDiscount')}%`, 'Off on online payment'],
  ]

  return (
    <div className="space-y-4">
      {/* Live preview */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
            What customers pay
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {preview.map(([Icon, value, label]) => (
              <li key={label} className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
                <Icon className="h-6 w-6 text-gold-bright" strokeWidth={1.8} />
                <p className="mt-2 break-words font-display text-xl font-extrabold">{value}</p>
                <p className="mt-0.5 text-xs leading-snug text-white/65">{label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-card"
      >
        <div className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-extrabold text-ink">Change Charges</h2>
          <span className="mt-2 block h-1 w-12 rounded-full bg-gold" />

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {FIELDS.map(([name, , label, help, Icon, sign, max]) => (
              <label key={name} className="block rounded-2xl border border-cream-line bg-white p-4">
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-[#9A6400]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-extrabold leading-snug text-ink">{label}</span>
                </span>

                <span className="mt-3 flex h-12 items-center overflow-hidden rounded-xl border border-cream-line bg-cream focus-within:border-[#FDB714] focus-within:ring-4 focus-within:ring-[#FDB714]/20">
                  {sign === '₹' && (
                    <span className="flex h-full w-11 shrink-0 items-center justify-center bg-ink text-base font-extrabold text-gold-bright">
                      ₹
                    </span>
                  )}
                  <input
                    type="number"
                    name={name}
                    inputMode="decimal"
                    min="0"
                    max={max}
                    step="any"
                    required
                    value={values[name]}
                    onChange={(e) => {
                      setMessage(null)
                      setValues((current) => ({ ...current, [name]: e.target.value }))
                    }}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent px-3 text-lg font-extrabold text-ink focus:outline-none"
                  />
                  {sign === '%' && (
                    <span className="flex h-full w-11 shrink-0 items-center justify-center bg-ink text-base font-extrabold text-gold-bright">
                      %
                    </span>
                  )}
                </span>
                <span className="mt-2 block text-xs text-muted">{help}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-cream-line bg-cream px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p
            role="status"
            className={`flex items-center justify-center gap-2 text-sm font-semibold ${
              message ? (message.ok ? 'text-emerald-600' : 'text-red-600') : 'text-muted'
            }`}
          >
            {message?.ok && <Check className="h-4 w-4" strokeWidth={3} />}
            {message?.text || (changed ? 'You have unsaved changes.' : 'No changes yet.')}
          </p>
          <button
            type="submit"
            disabled={pending || !changed}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Charges
          </button>
        </div>
      </form>
    </div>
  )
}
