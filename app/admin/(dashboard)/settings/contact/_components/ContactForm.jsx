'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Check,
  ExternalLink,
  Facebook,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Minus,
  Phone,
  Save,
} from 'lucide-react'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import { updateStoreContact } from '@/actions/admin/storeContact'
import { cleanContact, prettyPhone } from '@/lib/storeContact'
import { useToast } from '@/context/ToastContext'

const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-6'
const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const toForm = (contact) => ({
  ...contact,
  phone: prettyPhone(contact.phone),
  whatsapp: contact.whatsapp && prettyPhone(`+${contact.whatsapp}`),
})

function Field({ icon: Icon, label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-sm font-extrabold text-ink">
        <Icon className="h-4 w-4" />
        {label}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export default function ContactForm({ initialContact }) {
  const { showToast } = useToast()
  const [form, setForm] = useState(() => toForm(initialContact))
  const [saved, setSaved] = useState(() => toForm(initialContact))
  const [error, setError] = useState('')
  const [saving, startSaving] = useTransition()
  const changed = Object.keys(form).some((key) => form[key] !== saved[key])

  const input = (name, props) => (
    <input
      {...props}
      value={form[name]}
      onChange={(e) => {
        setError('')
        setForm({ ...form, [name]: e.target.value })
      }}
      disabled={saving}
      className={`${INPUT} h-12`}
    />
  )

  const save = (event) => {
    event.preventDefault()
    const { error: invalid } = cleanContact(form)
    if (invalid) {
      setError(invalid)
      return
    }
    startSaving(async () => {
      try {
        const result = await updateStoreContact(form)
        if (!result.success) {
          setError(result.error)
          return
        }
        const next = toForm(result.contact)
        setForm(next)
        setSaved(next)
        showToast('Contact details saved. The website is updated.', 'success')
      } catch {
        setError('Could not save the contact details. Please try again.')
      }
    })
  }

  // What visitors can see with the saved details.
  const shown = [
    ['Email in the footer and contact page', saved.email],
    ['Call button', saved.phone],
    ['WhatsApp button and support links', saved.whatsapp],
    ['Instagram link and home page feed', saved.instagram],
    ['Facebook link', saved.facebook],
    ['Address on printed receipts', saved.address],
  ]

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
              <Phone className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">How customers reach you</p>
              <p className="text-sm text-white/70">
                Used in the footer, contact page, floating buttons, receipts and emails.
              </p>
            </div>
          </div>
          <Link
            href="/contact"
            target="_blank"
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
          >
            <ExternalLink className="h-4 w-4" />
            View Contact Page
          </Link>
        </div>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className={`${CARD} space-y-4`}>
            <h2 className="font-display text-lg font-extrabold text-ink">Contact</h2>
            <p className="-mt-2 text-sm text-muted">Leave a box empty to hide it on the website.</p>
            <Field icon={Mail} label="Email">
              {input('email', { type: 'email', placeholder: 'info@sinetero.com', maxLength: 254 })}
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field icon={Phone} label="Phone number">
                {input('phone', { type: 'tel', placeholder: '98765 43210', maxLength: 22 })}
              </Field>
              <Field icon={WhatsAppIcon} label="WhatsApp number">
                {input('whatsapp', { type: 'tel', placeholder: '98765 43210', maxLength: 22 })}
              </Field>
            </div>
            <Field
              icon={WhatsAppIcon}
              label="First WhatsApp message"
              hint="Already typed for the customer when they open the chat."
            >
              {input('whatsapp_message', { maxLength: 200 })}
            </Field>
            <Field icon={MapPin} label="Address">
              {input('address', { placeholder: 'Shop number, street, city', maxLength: 200 })}
            </Field>
          </div>

          <div className={`${CARD} space-y-4`}>
            <h2 className="font-display text-lg font-extrabold text-ink">Social</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field icon={Instagram} label="Instagram" hint="Name or profile link.">
                {input('instagram', { placeholder: 'sinetero', maxLength: 120 })}
              </Field>
              <Field icon={Facebook} label="Facebook" hint="Page name or link.">
                {input('facebook', { placeholder: 'Page name', maxLength: 120 })}
              </Field>
            </div>
          </div>
        </div>

        <div className={CARD}>
          <h2 className="font-display text-lg font-extrabold text-ink">On the website now</h2>
          <ul className="mt-3 space-y-2">
            {shown.map(([label, value]) => (
              <li
                key={label}
                className="flex items-start gap-3 rounded-2xl border border-cream-line p-3"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    value ? 'bg-emerald-100 text-emerald-700' : 'bg-cream text-muted'
                  }`}
                >
                  {value ? <Check className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold text-ink">{label}</span>
                  <span className="block break-all text-xs text-muted">{value || 'Hidden'}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Save */}
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
        <p
          role="status"
          className={`text-center text-sm font-semibold sm:mr-auto sm:pl-2 sm:text-left ${
            error ? 'text-red-600' : 'text-muted'
          }`}
        >
          {error || (changed ? 'You have unsaved changes.' : 'No changes yet.')}
        </p>
        <button
          type="submit"
          disabled={saving || !changed}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </button>
      </div>
    </form>
  )
}
