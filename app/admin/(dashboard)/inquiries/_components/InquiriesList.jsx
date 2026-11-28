'use client'

import { useState } from 'react'
import {
  CheckCheck,
  Copy,
  Eye,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  Phone,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import { deleteInquiry, setInquiryStatus } from '@/actions/admin/inquiries'
import { useToast } from '@/context/ToastContext'

const FILTERS = [
  ['all', 'All'],
  ['unread', 'New'],
  ['read', 'Read'],
  ['replied', 'Replied'],
]
const BADGES = {
  unread: ['New', 'bg-gold text-ink'],
  read: ['Read', 'bg-cream text-muted'],
  replied: ['Replied', 'bg-emerald-100 text-emerald-700'],
}
const ROW_COLUMNS = 'xl:grid-cols-[minmax(0,1fr)_minmax(0,260px)_110px_90px_150px]'

// Fixed time zone so the server and the browser print the same time.
const formatDate = (value, withTime) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime && { hour: 'numeric', minute: '2-digit' }),
    timeZone: 'Asia/Kolkata',
  })

const statusOf = (inquiry) => (BADGES[inquiry.status] ? inquiry.status : 'read')
const nameOf = (inquiry) =>
  [inquiry.first_name, inquiry.last_name].filter(Boolean).join(' ') || 'No name'
// Older messages carried the number inside the text.
const phoneOf = (inquiry) =>
  inquiry.phone || inquiry.message?.match(/Phone:\s*(\+?[\d\s-]{8,18})/i)?.[1]?.trim() || ''

function replyLinks(inquiry) {
  const phone = phoneOf(inquiry)
  const digits = phone.replace(/\D/g, '')
  const hello = `Hi ${inquiry.first_name || 'there'},\n\nThank you for contacting SINETERO.\n\n`
  return {
    phone,
    // The address is encoded so it cannot add anything else to the email.
    email: inquiry.email
      ? `mailto:${encodeURIComponent(inquiry.email).replace(/%40/g, '@')}?subject=${encodeURIComponent('Your message to SINETERO')}&body=${encodeURIComponent(hello)}`
      : '',
    // WhatsApp needs the country code; ten digit numbers are Indian.
    whatsapp: digits
      ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(hello)}`
      : '',
    call: digits ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
  }
}

function Badge({ status }) {
  const [label, style] = BADGES[status]
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${style}`}
    >
      {label}
    </span>
  )
}

function Contact({ icon: Icon, value, onCopy }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-cream-line bg-cream p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-ink">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1 break-all text-sm font-bold text-ink">{value}</span>
      <button
        type="button"
        onClick={() => onCopy(value)}
        aria-label={`Copy ${value}`}
        title="Copy"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cream-line bg-white text-ink hover:border-ink"
      >
        <Copy className="h-4 w-4" />
      </button>
    </div>
  )
}

// The popup with the full message and the ways to reply.
function MessageModal({ inquiry, busy, onClose, onCopy, onStatus, onDelete }) {
  const status = statusOf(inquiry)
  const links = replyLinks(inquiry)
  const reply =
    'flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-extrabold transition-colors'
  const plain =
    'flex h-10 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink hover:border-ink disabled:opacity-50'

  return (
    <Overlay onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="message-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <div className="min-w-0">
            <h2 id="message-title" className="truncate font-display text-lg font-extrabold">
              {nameOf(inquiry)}
            </h2>
            <p className="text-xs text-white/65">{formatDate(inquiry.created_at, true)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Badge status={status} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-gold hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="space-y-2">
            {inquiry.email && <Contact icon={Mail} value={inquiry.email} onCopy={onCopy} />}
            {links.phone && <Contact icon={Phone} value={links.phone} onCopy={onCopy} />}
          </div>

          <p className="whitespace-pre-wrap break-words rounded-2xl border-l-4 border-gold bg-cream p-4 text-sm leading-relaxed text-ink">
            {inquiry.message}
          </p>

          <div className="flex flex-wrap gap-2">
            {links.email && (
              <a
                href={links.email}
                className={`${reply} bg-ink text-white hover:bg-gold hover:text-ink`}
              >
                <Mail className="h-4 w-4" />
                Reply by Email
              </a>
            )}
            {links.whatsapp && (
              <a
                href={links.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={`${reply} bg-[#25D366] text-white hover:bg-[#1DAF54]`}
              >
                <WhatsAppIcon className="h-5 w-5" />
                WhatsApp
              </a>
            )}
            {links.call && (
              <a
                href={links.call}
                className={`${reply} border border-cream-line bg-white text-ink hover:border-ink`}
              >
                <Phone className="h-4 w-4" />
                Call
              </a>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-cream-line p-4">
          {status !== 'replied' && (
            <button
              type="button"
              onClick={() => onStatus(inquiry, 'replied')}
              disabled={busy}
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-gold px-4 text-xs font-extrabold text-ink hover:bg-ink hover:text-white disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Mark as Replied
            </button>
          )}
          <button
            type="button"
            onClick={() => onStatus(inquiry, status === 'unread' ? 'read' : 'unread')}
            disabled={busy}
            className={plain}
          >
            {status === 'unread' ? <MailOpen className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
            {status === 'unread' ? 'Mark as Read' : 'Mark as New'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(inquiry)}
            disabled={busy}
            className={`${plain} ml-auto !text-red-600 hover:!border-red-300`}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </Overlay>
  )
}

export default function InquiriesList({ initialInquiries = [] }) {
  const { showToast } = useToast()
  const [inquiries, setInquiries] = useState(initialInquiries)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const count = (key) =>
    key === 'all' ? inquiries.length : inquiries.filter((i) => statusOf(i) === key).length

  const query = search.trim().toLowerCase()
  const shown = inquiries.filter(
    (i) =>
      (filter === 'all' || statusOf(i) === filter) &&
      (!query ||
        [nameOf(i), i.email, i.phone, i.message].some((value) =>
          value?.toLowerCase().includes(query)
        ))
  )
  const open = inquiries.find((i) => i.id === openId)

  const setStatus = async (inquiry, status) => {
    setBusyId(inquiry.id)
    try {
      const result = await setInquiryStatus(inquiry.id, status)
      if (result.success) {
        setInquiries((list) => list.map((i) => (i.id === inquiry.id ? { ...i, status } : i)))
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not update the message.', 'error')
    }
    setBusyId(null)
  }

  // Opening a new message marks it as read.
  const view = (inquiry) => {
    setOpenId(inquiry.id)
    if (statusOf(inquiry) === 'unread') setStatus(inquiry, 'read')
  }

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      showToast('Copied.', 'success')
    } catch {
      showToast('Could not copy.', 'error')
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteInquiry(toDelete.id)
      if (result.success) {
        setInquiries((list) => list.filter((i) => i.id !== toDelete.id))
        showToast('Message deleted.', 'success')
        setToDelete(null)
        setOpenId(null)
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not delete the message.', 'error')
    }
    setDeleting(false)
  }

  const unread = count('unread')

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
            <Inbox className="h-7 w-7" />
          </span>
          <div>
            <p className="font-display text-2xl font-extrabold">
              {unread
                ? `${unread} new ${unread === 1 ? 'message' : 'messages'}`
                : 'No new messages'}
            </p>
            <p className="text-sm text-white/70">
              {inquiries.length} in total, {count('replied')} replied
            </p>
          </div>
        </div>
      </section>

      {/* Filters and search */}
      <div className="flex flex-col gap-2 rounded-2xl border border-cream-line bg-panel p-3 lg:flex-row">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors ${
                filter === key
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              {label} ({count(key)})
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone or message"
            aria-label="Search messages"
            className="h-11 w-full rounded-xl border border-cream-line bg-white pl-10 pr-4 text-sm font-semibold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20"
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-14 text-center">
          <Inbox className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-display text-lg font-extrabold text-ink">
            {inquiries.length ? 'No message matches' : 'No messages yet'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {inquiries.length
              ? 'Change the filter or the search.'
              : 'Messages from the contact page appear here.'}
          </p>
        </div>
      ) : (
        <div>
          <div
            aria-hidden="true"
            className={`mb-2 hidden gap-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-muted xl:grid ${ROW_COLUMNS}`}
          >
            <span>Message</span>
            <span>Contact</span>
            <span>Date</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          <ul className="space-y-2">
            {shown.map((inquiry) => {
              const status = statusOf(inquiry)
              const isNew = status === 'unread'
              return (
                <li
                  key={inquiry.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-panel p-3 shadow-xs transition-shadow hover:shadow-card xl:grid xl:items-center ${ROW_COLUMNS} ${
                    isNew ? 'border-gold-bright' : 'border-cream-line'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-extrabold uppercase ${
                        isNew ? 'bg-ink text-white' : 'bg-cream text-ink'
                      }`}
                    >
                      {nameOf(inquiry).charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-ink">{nameOf(inquiry)}</p>
                      <p
                        className={`truncate text-sm ${isNew ? 'font-bold text-ink' : 'text-muted'}`}
                      >
                        {inquiry.message}
                      </p>
                    </div>
                  </div>
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-semibold text-ink" title={inquiry.email || ''}>
                      {inquiry.email || 'No email'}
                    </p>
                    <p className="truncate text-xs text-muted">{phoneOf(inquiry) || 'No phone'}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3 xl:contents">
                    <span className="text-xs font-semibold text-muted">
                      {formatDate(inquiry.created_at)}
                    </span>
                    <span>
                      <Badge status={status} />
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => view(inquiry)}
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(inquiry)}
                      aria-label={`Delete message from ${nameOf(inquiry)}`}
                      title="Delete"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Only one popup at a time: the delete question replaces the message. */}
      {open && !toDelete && (
        <MessageModal
          inquiry={open}
          busy={busyId === open.id}
          onClose={() => setOpenId(null)}
          onCopy={copy}
          onStatus={setStatus}
          onDelete={setToDelete}
        />
      )}

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-message-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="delete-message-title"
              className="mt-4 font-display text-lg font-extrabold text-ink"
            >
              Delete this message?
            </h2>
            <p className="mt-2 break-words text-sm text-muted">
              The message from {nameOf(toDelete)} will be gone for good.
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
