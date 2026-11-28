'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Lock, Mail, Phone, Save, ShieldCheck, User } from 'lucide-react'
import Logo from '@/components/Logo'
import { updateAdminProfile } from '@/actions/admin/profile'
import { MOBILE_HINT, MOBILE_PATTERN, typedMobile } from '@/lib/contactFields'

const INPUT =
  'peer h-[52px] w-full rounded-2xl border border-cream-line bg-white pl-[60px] pr-4 text-sm font-bold text-ink transition-colors placeholder:font-medium placeholder:text-muted/70 focus:border-[#FDB714] focus:outline-none focus:ring-4 focus:ring-[#FDB714]/20 disabled:cursor-not-allowed disabled:bg-cream-deep disabled:text-muted'

// The icon sits in a small tile inside the box and turns navy while typing.
function Field({ label, icon: Icon, note, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-extrabold text-ink">{label}</span>
      <span className="relative block">
        {children}
        <span className="pointer-events-none absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-[#FFF0C7] text-[#9A6400] peer-focus:bg-ink peer-focus:text-gold-bright">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </span>
      {note && (
        <span className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          {note}
        </span>
      )}
    </label>
  )
}

export default function ProfileForm({ initialProfile }) {
  const router = useRouter()
  const [saved, setSaved] = useState({
    full_name: initialProfile.full_name || '',
    phone: initialProfile.phone || '',
  })
  const [name, setName] = useState(saved.full_name)
  const [phone, setPhone] = useState(typedMobile(saved.phone))
  const [message, setMessage] = useState(null)
  const [pending, startTransition] = useTransition()

  const changed = name !== saved.full_name || phone !== typedMobile(saved.phone)
  const email = initialProfile.email || ''

  const handleSubmit = (e) => {
    e.preventDefault()
    setMessage(null)

    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        const res = await updateAdminProfile(formData)
        if (res.error) {
          setMessage({ ok: false, text: res.error })
          return
        }
        setSaved(res.profile)
        setName(res.profile.full_name)
        setPhone(res.profile.phone)
        setMessage({ ok: true, text: 'Profile updated successfully!' })
        router.refresh()
      } catch {
        setMessage({ ok: false, text: 'Could not save the profile. Please try again.' })
      }
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-card"
    >
      {/* Cover */}
      <div className="relative h-28 overflow-hidden bg-ink sm:h-32">
        <svg
          aria-hidden="true"
          viewBox="0 0 600 130"
          preserveAspectRatio="none"
          className="absolute bottom-0 right-0 h-full w-3/4"
        >
          <path d="M0 130C150 125 210 80 340 78C470 76 500 22 600 26V130Z" fill="#FDB714" />
        </svg>
        <div aria-hidden="true" className="absolute right-6 top-4 opacity-20">
          <Logo onDark markOnly className="h-20" />
        </div>
        <p className="relative px-6 pt-5 text-[11px] font-extrabold uppercase tracking-[0.3em] text-white/70">
          Your account
        </p>
      </div>

      {/* Who is signed in */}
      <div className="relative -mt-12 flex flex-col items-center px-6 text-center sm:flex-row sm:items-end sm:gap-5 sm:text-left">
        <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gold font-display text-4xl font-extrabold uppercase text-ink shadow-card ring-4 ring-white">
          {(saved.full_name || email || 'A').charAt(0)}
        </span>
        <div className="mt-3 min-w-0 max-w-full sm:mt-0 sm:pb-1">
          <p className="truncate font-display text-xl font-extrabold text-ink">
            {saved.full_name || 'Admin'}
          </p>
          <p className="truncate text-sm text-muted">{email}</p>
        </div>
        <span className="mt-3 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FFF0C7] px-3.5 py-1.5 text-xs font-extrabold text-[#7A4F00] sm:mb-2 sm:ml-auto sm:mt-0">
          <ShieldCheck className="h-4 w-4" />
          Administrator
        </span>
      </div>

      {/* Details */}
      <div className="px-6 pb-6 pt-6">
        <div className="border-t border-cream-line pt-5">
          <h2 className="font-display text-lg font-extrabold text-ink">Personal Details</h2>
          <span className="mt-2 block h-1 w-12 rounded-full bg-gold" />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Full Name" icon={User}>
            <input
              type="text"
              name="fullName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
              autoComplete="name"
              placeholder="Your name"
              className={INPUT}
            />
          </Field>

          <Field label="Mobile Number" icon={Phone}>
            <input
              type="tel"
              name="phone"
              inputMode="numeric"
              pattern={MOBILE_PATTERN}
              title={MOBILE_HINT}
              value={phone}
              onChange={(e) => setPhone(typedMobile(e.target.value))}
              placeholder="9876543210"
              autoComplete="tel"
              className={INPUT}
            />
          </Field>

          <Field
            label="Email Address"
            icon={Mail}
            note="This is your login email, so it cannot be changed here."
            className="sm:col-span-2"
          >
            <input type="email" value={email} disabled readOnly className={INPUT} />
          </Field>
        </div>
      </div>

      {/* Save */}
      <div className="flex flex-col-reverse gap-3 border-t border-cream-line bg-cream px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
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
          Save Changes
        </button>
      </div>
    </form>
  )
}
