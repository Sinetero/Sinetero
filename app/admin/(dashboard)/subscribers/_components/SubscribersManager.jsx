'use client'

import { useState } from 'react'
import {
  Check,
  Copy,
  Download,
  Loader2,
  Mail,
  Search,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import { deleteSubscriber } from '@/actions/admin/subscribers'
import { useToast } from '@/context/ToastContext'
import CampaignComposer from './CampaignComposer'

const MONTH = 30 * 24 * 60 * 60 * 1000

// Fixed time zone so the server and the browser print the same day.
const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })

// A spreadsheet must never read an address as a formula.
const csvCell = (value) => {
  const text = String(value).replace(/"/g, '""')
  return `"${/^[=+\-@\t\r]/.test(text) ? `'${text}` : text}"`
}

export default function SubscribersManager({
  initialSubscribers = [],
  couponCodes,
  shopLink,
  emailReady,
}) {
  const { showToast } = useToast()
  const [subscribers, setSubscribers] = useState(initialSubscribers)
  const [tab, setTab] = useState('list')
  const [search, setSearch] = useState('')
  const [copied, setCopied] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const query = search.trim().toLowerCase()
  const shown = subscribers.filter((s) => s.email.toLowerCase().includes(query))
  const recent = subscribers.filter((s) => Date.now() - new Date(s.created_at) < MONTH).length

  const copy = async (text, key, message) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
      showToast(message, 'success')
    } catch {
      showToast('Could not copy.', 'error')
    }
  }

  const download = () => {
    const lines = subscribers.map(
      (s) => `${csvCell(s.email)},${csvCell(new Date(s.created_at).toISOString())}`
    )
    const file = new Blob([['Email,Date Subscribed', ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `sinetero-subscribers-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteSubscriber(toDelete.id)
      if (result.success) {
        setSubscribers((list) => list.filter((s) => s.id !== toDelete.id))
        showToast('Subscriber removed.', 'success')
        setToDelete(null)
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not remove the subscriber.', 'error')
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
              <Users className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {subscribers.length} {subscribers.length === 1 ? 'subscriber' : 'subscribers'}
              </p>
              <p className="text-sm text-white/70">{recent} joined in the last 30 days</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                copy(subscribers.map((s) => s.email).join(', '), 'all', 'All emails copied.')
              }
              disabled={!subscribers.length}
              className="flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright disabled:opacity-40"
            >
              {copied === 'all' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              Copy All
            </button>
            <button
              type="button"
              onClick={download}
              disabled={!subscribers.length}
              className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink transition-colors hover:bg-white disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </button>
          </div>
        </div>
      </section>

      {!emailReady && (
        <p className="flex items-start gap-3 rounded-2xl bg-[#FFF3D1] p-4 text-sm text-ink">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            <strong>Email sending is not set up.</strong> Add BREVO_API_KEY and BREVO_SENDER_EMAIL
            to your .env file and restart the website. Until then no email goes out.
          </span>
        </p>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Subscribers"
        className="flex flex-wrap gap-2 rounded-2xl border border-cream-line bg-panel p-3"
      >
        {[
          ['list', 'Subscriber List', Users],
          ['email', 'Send Email', Mail],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors ${
              tab === key
                ? 'border-gold-bright bg-gold text-ink'
                : 'border-cream-line bg-white text-ink hover:border-ink'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Both stay in the page so an unfinished email is not lost. */}
      <div className={tab === 'list' ? 'space-y-3' : 'hidden'}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email"
            aria-label="Search subscribers"
            className="h-12 w-full rounded-2xl border border-cream-line bg-white pl-11 pr-4 text-sm font-semibold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20"
          />
        </div>

        {shown.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-14 text-center">
            <Mail className="mx-auto h-10 w-10 text-muted" />
            <p className="mt-3 font-display text-lg font-extrabold text-ink">
              {subscribers.length ? 'No email matches' : 'No subscribers yet'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {subscribers.length
                ? 'Change the search.'
                : 'People who sign up on the website appear here.'}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,360px),1fr))] gap-3">
            {shown.map((subscriber) => (
              <li
                key={subscriber.id}
                className="flex items-center gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-xs"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFF0C7] font-display text-base font-extrabold uppercase text-ink">
                  {subscriber.email.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-ink" title={subscriber.email}>
                    {subscriber.email}
                  </p>
                  <p className="text-xs text-muted">Joined {formatDate(subscriber.created_at)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copy(subscriber.email, subscriber.id, 'Email copied.')}
                  aria-label={`Copy ${subscriber.email}`}
                  title="Copy email"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-ink hover:border-ink"
                >
                  {copied === subscriber.id ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setToDelete(subscriber)}
                  aria-label={`Remove ${subscriber.email}`}
                  title="Remove"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={tab === 'email' ? '' : 'hidden'}>
        <CampaignComposer
          count={subscribers.length}
          emailReady={emailReady}
          couponCodes={couponCodes}
          shopLink={shopLink}
        />
      </div>

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2 id="remove-title" className="mt-4 font-display text-lg font-extrabold text-ink">
              Remove subscriber?
            </h2>
            <p className="mt-2 break-all text-sm text-muted">
              {toDelete.email} will not get your emails any more. This cannot be undone.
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
                Remove
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
