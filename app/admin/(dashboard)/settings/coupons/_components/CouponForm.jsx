'use client'

import { useState } from 'react'
import { IndianRupee, Loader2, Percent, Save, X } from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import { createCoupon, updateCoupon } from '@/actions/admin/coupons'
import { cleanCoupon, toDateInput } from '@/lib/coupons'

const INPUT =
  'h-12 w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const toForm = (coupon) => ({
  code: coupon?.code || '',
  type: coupon?.type || 'percentage',
  value: String(coupon?.value ?? ''),
  min_purchase: coupon?.min_purchase ? String(coupon.min_purchase) : '',
  max_discount: coupon?.max_discount ? String(coupon.max_discount) : '',
  usage_limit: coupon?.usage_limit ? String(coupon.usage_limit) : '',
  starts_on: toDateInput(coupon?.starts_at),
  ends_on: toDateInput(coupon?.expires_at),
  is_active: coupon?.is_active ?? true,
  show_at_checkout: coupon?.show_at_checkout ?? false,
})

const money = (value) => `₹${Number(value).toLocaleString('en-IN')}`
const day = (value) =>
  new Date(`${value}T12:00:00+05:30`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })

// The rules written as one sentence, so a mistake is easy to spot.
function summary(form) {
  if (!Number(form.value)) return 'Enter the discount to see what customers get.'
  const percent = form.type === 'percentage'
  let line = `${percent ? `${form.value}%` : money(form.value)} discount`
  line += Number(form.min_purchase)
    ? ` on orders of ${money(form.min_purchase)} or more`
    : ' on any order'
  if (percent && Number(form.max_discount)) line += `, at most ${money(form.max_discount)}`
  line += '.'
  if (form.starts_on) line += ` Starts ${day(form.starts_on)}.`
  line += form.ends_on ? ` Ends ${day(form.ends_on)}.` : ' No end date.'
  if (Number(form.usage_limit)) line += ` Can be used ${form.usage_limit} times in total.`
  return line
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-extrabold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export default function CouponForm({ coupon, onClose, onSaved }) {
  const [form, setForm] = useState(() => toForm(coupon))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const percent = form.type === 'percentage'

  const set = (name, value) => {
    setError('')
    setForm((current) => ({ ...current, [name]: value }))
  }
  const field = (name, props) => (
    <input
      {...props}
      value={form[name]}
      onChange={(e) => set(name, e.target.value)}
      disabled={saving}
      className={INPUT}
    />
  )
  const amount = { type: 'number', min: '0', step: '1' }

  const close = () => {
    if (!saving) onClose()
  }

  const save = async (event) => {
    event.preventDefault()
    const { error: invalid } = cleanCoupon(form)
    if (invalid) {
      setError(invalid)
      return
    }
    setSaving(true)
    try {
      const result = coupon ? await updateCoupon(coupon.id, form) : await createCoupon(form)
      if (result.success) {
        onSaved(result.coupon, !coupon)
        return
      }
      setError(result.error)
    } catch {
      setError('Could not save the coupon. Please try again.')
    }
    setSaving(false)
  }

  return (
    <Overlay onClose={close}>
      <form
        onSubmit={save}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="coupon-form-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <h2 id="coupon-form-title" className="font-display text-lg font-extrabold">
            {coupon ? 'Edit Coupon' : 'New Coupon'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-gold hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
          <Field label="Coupon code" hint="Customers type this at checkout.">
            <input
              value={form.code}
              onChange={(e) =>
                set('code', e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
              }
              maxLength={30}
              placeholder="FESTIVE200"
              disabled={saving}
              className={`${INPUT} font-mono !font-extrabold tracking-widest`}
            />
          </Field>

          <div>
            <p className="mb-2 text-sm font-extrabold text-ink">Discount type</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['percentage', 'Percentage', Percent],
                ['flat', 'Fixed Amount', IndianRupee],
              ].map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={form.type === key}
                  onClick={() => set('type', key)}
                  disabled={saving}
                  className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-extrabold transition-colors ${
                    form.type === key
                      ? 'border-gold-bright bg-gold text-ink'
                      : 'border-cream-line bg-white text-ink hover:border-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={percent ? 'Discount (%)' : 'Discount (₹)'}>
              {field('value', { ...amount, placeholder: percent ? '10' : '200' })}
            </Field>
            <Field label="Minimum order (₹)" hint="Leave empty for any order.">
              {field('min_purchase', { ...amount, placeholder: '999' })}
            </Field>
            {percent && (
              <Field label="Highest discount (₹)" hint="Leave empty for no limit.">
                {field('max_discount', { ...amount, placeholder: '300' })}
              </Field>
            )}
            <Field label="Total uses" hint="Leave empty for unlimited.">
              {field('usage_limit', { ...amount, min: '1', placeholder: '100' })}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" hint="Leave empty to start now.">
              {field('starts_on', { type: 'date' })}
            </Field>
            <Field label="End date" hint="Works until the end of this day.">
              {field('ends_on', { type: 'date', min: form.starts_on || undefined })}
            </Field>
          </div>

          <label className="relative flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-cream-line bg-cream p-4">
            <span>
              <span className="block text-sm font-extrabold text-ink">Coupon is on</span>
              <span className="block text-xs text-muted">Turn off to stop it without deleting.</span>
            </span>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => set('is_active', e.target.checked)}
              disabled={saving}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-ink/25 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/40"
            />
          </label>

          <label className="relative flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-cream-line bg-cream p-4">
            <span>
              <span className="block text-sm font-extrabold text-ink">Show at checkout</span>
              <span className="block text-xs text-muted">Every shopper sees this code as a suggestion.</span>
            </span>
            <input
              type="checkbox"
              checked={form.show_at_checkout}
              onChange={(e) => set('show_at_checkout', e.target.checked)}
              disabled={saving}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-ink/25 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/40"
            />
          </label>

          <p className="rounded-2xl bg-[#FFF3D1] p-4 text-sm font-semibold text-ink">
            {summary(form)}
          </p>
        </div>

        <div className="shrink-0 border-t border-cream-line p-4">
          {error && (
            <p role="alert" className="mb-3 text-sm font-semibold text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="h-11 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 items-center gap-2 rounded-xl bg-gold px-6 text-sm font-extrabold text-ink hover:bg-ink hover:text-white disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {coupon ? 'Save Changes' : 'Create Coupon'}
            </button>
          </div>
        </div>
      </form>
    </Overlay>
  )
}
