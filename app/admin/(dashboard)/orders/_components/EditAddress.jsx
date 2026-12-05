'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Pencil, X } from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import { updateOrderAddress } from '@/actions/admin/orders'
import { useToast } from '@/context/ToastContext'
import { INDIAN_STATES } from '@/lib/indianStates'

const INPUT =
  'h-11 w-full min-w-0 rounded-xl border border-cream-line bg-white px-3 text-sm font-semibold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const FIELDS = [
  ['fullName', 'Full name', 80, true],
  ['phone', 'Mobile number', 20, true],
  ['alternatePhone', 'Alternate number', 20, false],
  ['zipCode', 'PIN code', 10, true],
  ['street', 'Address', 150, true, true],
  ['street2', 'Landmark / second line', 150, false, true],
  ['city', 'City', 50, true],
]

const formOf = (address) => ({
  fullName: address?.full_name || '',
  phone: address?.phone || '',
  alternatePhone: address?.alternate_phone || '',
  street: address?.address_line_1 || '',
  street2: address?.address_line_2 || '',
  city: address?.city || '',
  state: address?.state || '',
  zipCode: address?.postal_code || '',
})

export default function EditAddress({ orderId, address, booked }) {
  const router = useRouter()
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(() => formOf(address))
  const [error, setError] = useState('')
  const [saving, startSaving] = useTransition()

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }))

  const show = () => {
    setForm(formOf(address))
    setError('')
    setOpen(true)
  }
  const close = () => !saving && setOpen(false)

  const save = (event) => {
    event.preventDefault()
    setError('')
    startSaving(async () => {
      try {
        const result = await updateOrderAddress(orderId, form)
        if (result.success === false) {
          setError(result.error)
          return
        }
        setOpen(false)
        showToast('Address saved.', 'success')
        router.refresh()
      } catch {
        setError('Could not save the address. Please try again.')
      }
    })
  }

  // A saved state that is not in the list stays selectable.
  const states =
    form.state && !INDIAN_STATES.includes(form.state)
      ? [form.state, ...INDIAN_STATES]
      : INDIAN_STATES

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="flex h-9 items-center gap-1.5 rounded-lg border border-cream-line bg-white px-3 text-xs font-bold text-ink hover:border-ink"
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </button>

      {open && (
        <Overlay onClose={close}>
          <form
            onSubmit={save}
            className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl bg-panel p-5 shadow-card"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-ink">Edit address</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-cream-deep"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {booked && (
              <p className="mb-3 rounded-xl bg-[#FFF3D1] p-3 text-xs font-semibold text-ink">
                This order is already in Shiprocket. Saving here does not change the address
                there, so change it in Shiprocket too, or cancel it there and send it again.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              {FIELDS.map(([key, label, max, required, wide]) => (
                <label key={key} className={`block ${wide ? 'col-span-2' : ''}`}>
                  <span className="mb-1.5 block text-xs font-extrabold text-ink">{label}</span>
                  <input
                    value={form[key]}
                    onChange={set(key)}
                    maxLength={max}
                    required={required}
                    className={INPUT}
                  />
                </label>
              ))}
              <label className="block">
                <span className="mb-1.5 block text-xs font-extrabold text-ink">State</span>
                <select value={form.state} onChange={set('state')} required className={INPUT}>
                  <option value="">Choose</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
                {error}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="h-11 rounded-xl border border-cream-line px-5 text-sm font-extrabold text-ink disabled:opacity-50"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink hover:bg-ink hover:text-white disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Address
              </button>
            </div>
          </form>
        </Overlay>
      )}
    </>
  )
}
