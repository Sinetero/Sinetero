'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Check,
  Copy,
  Loader2,
  Megaphone,
  Pencil,
  ShoppingBag,
  Plus,
  Ticket,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import { deleteCoupon, toggleCouponStatus } from '@/actions/admin/coupons'
import { couponStatus } from '@/lib/coupons'
import { useToast } from '@/context/ToastContext'
import CouponForm from './CouponForm'

const STATUS = {
  active: ['Active', 'bg-emerald-100 text-emerald-700'],
  scheduled: ['Scheduled', 'bg-[#E4EDF9] text-[#1F4B86]'],
  expired: ['Expired', 'bg-red-100 text-red-700'],
  used: ['Used up', 'bg-amber-100 text-amber-800'],
  off: ['Off', 'bg-white text-muted border border-cream-line'],
}
const FILTERS = [
  ['all', 'All', () => true],
  ['active', 'Active', (s) => s === 'active'],
  ['scheduled', 'Scheduled', (s) => s === 'scheduled'],
  ['ended', 'Ended', (s) => s === 'expired' || s === 'used'],
  ['off', 'Off', (s) => s === 'off'],
]

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`
// Fixed time zone so the server and the browser print the same day.
const day = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })

function validity({ starts_at: starts, expires_at: ends }) {
  if (starts && ends) return `${day(starts)} to ${day(ends)}`
  if (ends) return `Until ${day(ends)}`
  if (starts) return `From ${day(starts)}`
  return 'No end date'
}

function CouponCard({ coupon, advertised, busy, copied, onCopy, onToggle, onEdit, onDelete }) {
  const status = couponStatus(coupon)
  const [label, style] = STATUS[status]
  const active = status === 'active'
  const used = Number(coupon.used_count || 0)
  const rows = [
    ['Minimum order', Number(coupon.min_purchase) ? money(coupon.min_purchase) : 'Any order'],
    ['Valid', validity(coupon)],
    ['Used', coupon.usage_limit ? `${used} of ${coupon.usage_limit}` : `${used} times`],
  ]

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-xs transition-shadow hover:shadow-card">
      <div
        className={`relative overflow-hidden p-5 ${active ? 'bg-ink text-white' : 'bg-cream text-ink'}`}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute -bottom-16 -right-10 h-32 w-32 rounded-full bg-gold/20"
          />
        )}
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p
              className={`font-display text-3xl font-extrabold ${active ? 'text-gold-bright' : ''}`}
            >
              {coupon.type === 'percentage' ? `${Number(coupon.value)}%` : money(coupon.value)}
            </p>
            <p className={`text-xs font-bold ${active ? 'text-white/70' : 'text-muted'}`}>
              {coupon.type === 'percentage' && coupon.max_discount
                ? `discount, at most ${money(coupon.max_discount)}`
                : 'discount'}
            </p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${style}`}>
            {label}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 border-t-2 border-dashed border-cream-line p-4">
        <button
          type="button"
          onClick={() => onCopy(coupon)}
          title="Copy code"
          className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-gold-bright bg-[#FFF3D1] px-4 py-3 text-left hover:bg-[#FFE9AE]"
        >
          <span className="min-w-0 break-all font-mono text-lg font-black tracking-widest text-ink">
            {coupon.code}
          </span>
          {copied ? (
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <Copy className="h-4 w-4 shrink-0 text-ink" />
          )}
        </button>

        <dl className="space-y-1.5 text-sm">
          {rows.map(([term, value]) => (
            <div key={term} className="flex justify-between gap-3">
              <dt className="text-muted">{term}</dt>
              <dd className="text-right font-bold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {coupon.usage_limit > 0 && (
          <div className="h-2 overflow-hidden rounded-full bg-cream">
            <div
              className="h-full rounded-full bg-gold"
              style={{ width: `${Math.min(100, (used / coupon.usage_limit) * 100)}%` }}
            />
          </div>
        )}
        {advertised && (
          <p className="flex items-center gap-2 text-xs font-bold text-ink">
            <Megaphone className="h-4 w-4" />
            Shown in the announcement bar
          </p>
        )}
        {coupon.show_at_checkout && (
          <p className="flex items-center gap-2 text-xs font-bold text-ink">
            <ShoppingBag className="h-4 w-4" />
            Suggested at checkout
          </p>
        )}

        <div className="mt-auto flex items-center gap-2 border-t border-cream-line pt-3">
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(coupon.is_active)}
            aria-label={`Coupon ${coupon.code} is on`}
            onClick={() => onToggle(coupon)}
            disabled={busy}
            className="mr-auto flex items-center gap-2 disabled:opacity-60"
          >
            <span
              className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                coupon.is_active ? 'justify-end bg-emerald-500' : 'justify-start bg-ink/25'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white shadow">
                {busy && <Loader2 className="h-3 w-3 animate-spin text-ink" />}
              </span>
            </span>
            <span className="text-xs font-extrabold text-ink">
              {coupon.is_active ? 'On' : 'Off'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onEdit(coupon)}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(coupon)}
            aria-label={`Delete ${coupon.code}`}
            title="Delete"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function CouponsList({ initialCoupons = [], advertised = '' }) {
  const { showToast } = useToast()
  const [coupons, setCoupons] = useState(initialCoupons)
  const [filter, setFilter] = useState('all')
  // null: closed, {}: new coupon, { coupon }: editing
  const [editor, setEditor] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const matching = (test) => coupons.filter((c) => test(couponStatus(c)))
  const shown = matching(FILTERS.find(([key]) => key === filter)[2])
  const activeCount = matching((s) => s === 'active').length

  const spotlight = coupons.find((c) => c.code.toUpperCase() === advertised)
  const brokenSpotlight =
    advertised && (!spotlight || couponStatus(spotlight) !== 'active') ? advertised : ''

  const toggle = async (coupon) => {
    const on = !coupon.is_active
    setBusyId(coupon.id)
    try {
      const result = await toggleCouponStatus(coupon.id, on)
      if (result.success) {
        setCoupons((list) =>
          list.map((c) => (c.id === coupon.id ? { ...c, is_active: on } : c))
        )
        showToast(`${coupon.code} is ${on ? 'on' : 'off'}.`, 'success')
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not update the coupon.', 'error')
    }
    setBusyId(null)
  }

  const copy = async (coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code)
      setCopiedId(coupon.id)
      setTimeout(() => setCopiedId(null), 2000)
      showToast('Code copied.', 'success')
    } catch {
      showToast('Could not copy.', 'error')
    }
  }

  const saved = (coupon, isNew) => {
    setCoupons((list) =>
      isNew ? [coupon, ...list] : list.map((c) => (c.id === coupon.id ? coupon : c))
    )
    if (isNew) setFilter('all')
    setEditor(null)
    showToast(isNew ? 'Coupon created.' : 'Coupon saved.', 'success')
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteCoupon(toDelete.id)
      if (result.success) {
        setCoupons((list) => list.filter((c) => c.id !== toDelete.id))
        showToast('Coupon deleted.', 'success')
        setToDelete(null)
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not delete the coupon.', 'error')
    }
    setDeleting(false)
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink">
              <Ticket className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {coupons.length} {coupons.length === 1 ? 'coupon' : 'coupons'}
              </p>
              <p className="text-sm text-white/70">{activeCount} customers can use right now</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditor({})}
            className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink transition-colors hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            New Coupon
          </button>
        </div>
      </section>

      {brokenSpotlight && (
        <p
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#FFF3D1] p-4 text-sm text-ink"
        >
          <TriangleAlert className="h-5 w-5 shrink-0" />
          <span className="min-w-[220px] flex-1">
            <strong>The announcement bar is showing the code {brokenSpotlight}</strong>, but
            customers cannot use it. Create or switch on this coupon, or change the announcement.
          </span>
          <Link
            href="/admin/announcements"
            prefetch={false}
            className="rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white hover:bg-gold hover:text-ink"
          >
            Open Announcements
          </Link>
        </p>
      )}

      {coupons.length > 0 && (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-cream-line bg-panel p-3">
          {FILTERS.map(([key, label, test]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors ${
                filter === key
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              {label} ({matching(test).length})
            </button>
          ))}
        </div>
      )}

      {coupons.length === 0 ? (
        <button
          type="button"
          onClick={() => setEditor({})}
          className="flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-16 text-center transition-colors hover:border-gold-bright"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7] text-ink">
            <Ticket className="h-7 w-7" />
          </span>
          <span className="font-display text-lg font-extrabold text-ink">No coupons yet</span>
          <span className="text-sm text-muted">
            Create one and customers can use its code at checkout.
          </span>
        </button>
      ) : shown.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-12 text-center text-sm text-muted">
          No coupon in this list.
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
          {shown.map((coupon) => (
            <CouponCard
              key={coupon.id}
              coupon={coupon}
              advertised={coupon.code.toUpperCase() === advertised}
              busy={busyId === coupon.id}
              copied={copiedId === coupon.id}
              onCopy={copy}
              onToggle={toggle}
              onEdit={(item) => setEditor({ coupon: item })}
              onDelete={setToDelete}
            />
          ))}
        </div>
      )}

      {editor && (
        <CouponForm coupon={editor.coupon} onClose={() => setEditor(null)} onSaved={saved} />
      )}

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-coupon-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="delete-coupon-title"
              className="mt-4 break-all font-display text-lg font-extrabold text-ink"
            >
              Delete {toDelete.code}?
            </h2>
            <p className="mt-2 text-sm text-muted">
              Customers will not be able to use this code, and its use count is lost. To only stop
              it, switch it off instead.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setToDelete(null)}
                disabled={deleting}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
