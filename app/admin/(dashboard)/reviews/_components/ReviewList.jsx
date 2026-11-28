'use client'

import { useState } from 'react'
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Loader2,
  Mail,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Overlay from '@/components/admin/Overlay'
import { deleteReview, setReviewApproval } from '@/actions/admin/reviews'
import { useToast } from '@/context/ToastContext'

// The home page shows this many of the newest approved reviews.
const HOME_LIMIT = 3
const ROW_COLUMNS = 'xl:grid-cols-[minmax(0,1fr)_minmax(0,230px)_105px_100px_250px]'
const SELECT =
  'h-11 min-w-0 rounded-xl border border-cream-line bg-white px-3 text-sm font-bold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

// Fixed time zone so the server and the browser print the same day.
const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })

// Some older reviews keep the writer's name at the start of the text.
function read(review) {
  const text = review.review_text || ''
  const match = text.match(/^\[Customer:\s*([^\]]+)\]\s*([\s\S]*)$/)
  const email = review.profiles?.email || ''
  return {
    name:
      match?.[1].trim() || review.profiles?.full_name || email.split('@')[0] || 'Customer',
    comment: match ? match[2].trim() : text,
    email,
    product: review.products?.name || 'Removed product',
    image: review.products?.featured_image_url || '/images/fallback.svg',
    link: `/shop/${review.products?.slug || review.product_id}`,
    rating: Number(review.rating) || 0,
  }
}

function Stars({ value, className = 'h-4 w-4' }) {
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${className} ${
            star <= value ? 'fill-gold-bright text-gold-bright' : 'fill-ink/10 text-ink/10'
          }`}
        />
      ))}
    </span>
  )
}

function Status({ approved }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
        approved ? 'bg-emerald-100 text-emerald-700' : 'bg-gold text-ink'
      }`}
    >
      {approved ? 'Live' : 'Waiting'}
    </span>
  )
}

// Approve a waiting review, or hide a live one.
function ApprovalButton({ review, busy, onToggle, className }) {
  const approved = review.is_approved
  const Icon = approved ? EyeOff : Check
  return (
    <button
      type="button"
      onClick={() => onToggle(review)}
      disabled={busy}
      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-colors disabled:opacity-50 ${
        approved
          ? 'border border-cream-line bg-white text-ink hover:border-ink'
          : 'bg-emerald-600 text-white hover:bg-emerald-700'
      } ${className || ''}`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      {approved ? 'Hide' : 'Approve'}
    </button>
  )
}

function ReviewModal({ review, busy, onClose, onToggle, onDelete }) {
  const info = read(review)
  return (
    <Overlay onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <div className="min-w-0">
            <h2 id="review-title" className="truncate font-display text-lg font-extrabold">
              {info.name}
            </h2>
            <p className="text-xs text-white/65">{formatDate(review.created_at)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Status approved={review.is_approved} />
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
          <a
            href={info.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-cream-line bg-cream p-3 hover:border-ink"
          >
            <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
              <SmartImage src={info.image} alt="" sizes="56px" />
            </span>
            <span className="min-w-0 flex-1 text-sm font-extrabold text-ink">{info.product}</span>
            <ExternalLink className="h-4 w-4 shrink-0 text-muted" />
          </a>

          <div className="flex items-center gap-2">
            <Stars value={info.rating} className="h-5 w-5" />
            <span className="text-sm font-extrabold text-ink">{info.rating} of 5</span>
          </div>

          <p className="whitespace-pre-wrap break-words rounded-2xl border-l-4 border-gold bg-cream p-4 text-sm leading-relaxed text-ink">
            {info.comment || 'The customer gave stars without writing anything.'}
          </p>

          {info.email && (
            <a
              href={`mailto:${encodeURIComponent(info.email).replace(/%40/g, '@')}`}
              className="flex items-center gap-2 break-all text-sm font-bold text-ink underline"
            >
              <Mail className="h-4 w-4 shrink-0" />
              {info.email}
            </a>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-cream-line p-4">
          <ApprovalButton review={review} busy={busy} onToggle={onToggle} />
          <button
            type="button"
            onClick={() => onDelete(review)}
            disabled={busy}
            className="ml-auto flex h-10 items-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-red-600 hover:border-red-300 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </Overlay>
  )
}

export default function ReviewList({ initialReviews = [], shownOnHome = false }) {
  const { showToast } = useToast()
  const [reviews, setReviews] = useState(initialReviews)
  const [status, setStatus] = useState('all')
  const [rating, setRating] = useState('all')
  const [product, setProduct] = useState('all')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const live = reviews.filter((r) => r.is_approved)
  const waiting = reviews.length - live.length
  const average = live.length
    ? (live.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / live.length).toFixed(1)
    : null
  const onHome = new Set(
    shownOnHome
      ? live
          .slice(0, 12)
          .filter((r) => r.review_text && r.products)
          .slice(0, HOME_LIMIT)
          .map((r) => r.id)
      : []
  )
  const products = [
    ...new Map(reviews.map((r) => [r.product_id, read(r).product])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1]))

  const query = search.trim().toLowerCase()
  const shown = reviews.filter((r) => {
    if (status !== 'all' && (status === 'live') !== Boolean(r.is_approved)) return false
    if (rating !== 'all' && Number(r.rating) !== Number(rating)) return false
    if (product !== 'all' && r.product_id !== product) return false
    if (!query) return true
    const info = read(r)
    return [info.name, info.email, info.comment, info.product].some((value) =>
      value.toLowerCase().includes(query)
    )
  })
  const open = reviews.find((r) => r.id === openId)

  const filtered = status !== 'all' || rating !== 'all' || product !== 'all' || Boolean(query)
  const clear = () => {
    setStatus('all')
    setRating('all')
    setProduct('all')
    setSearch('')
  }

  const toggle = async (review) => {
    const approved = !review.is_approved
    setBusyId(review.id)
    try {
      const result = await setReviewApproval(review.id, approved)
      if (result.success) {
        setReviews((list) =>
          list.map((r) => (r.id === review.id ? { ...r, is_approved: approved } : r))
        )
        showToast(
          approved ? 'The review is now on the website.' : 'The review is hidden.',
          'success'
        )
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not update the review.', 'error')
    }
    setBusyId(null)
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteReview(toDelete.id)
      if (result.success) {
        setReviews((list) => list.filter((r) => r.id !== toDelete.id))
        showToast('Review deleted.', 'success')
        setToDelete(null)
        setOpenId(null)
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not delete the review.', 'error')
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
        <div className="relative flex flex-wrap items-center gap-x-10 gap-y-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
              <Star className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {waiting
                  ? `${waiting} ${waiting === 1 ? 'review' : 'reviews'} waiting`
                  : 'No reviews waiting'}
              </p>
              <p className="text-sm text-white/70">
                {reviews.length} in total, {live.length} live on the website
              </p>
            </div>
          </div>

          <div>
            <p className="font-display text-2xl font-extrabold">
              {average ? `${average} of 5` : 'No rating yet'}
            </p>
            <p className="text-sm text-white/70">Average of live reviews</p>
          </div>

          {reviews.length > 0 && (
            <ul className="min-w-[220px] max-w-sm flex-1 space-y-1">
              {[5, 4, 3, 2, 1].map((value) => {
                const total = reviews.filter((r) => Number(r.rating) === value).length
                return (
                  <li key={value}>
                    <button
                      type="button"
                      onClick={() => setRating(rating === String(value) ? 'all' : String(value))}
                      aria-pressed={rating === String(value)}
                      className={`flex w-full items-center gap-2 rounded-lg px-1.5 text-xs font-bold hover:bg-white/10 ${
                        rating === String(value) ? 'bg-white/10' : ''
                      }`}
                    >
                      <span className="w-10 text-left">{value} star</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                        <span
                          className="block h-full rounded-full bg-gold"
                          style={{ width: `${(total / reviews.length) * 100}%` }}
                        />
                      </span>
                      <span className="w-6 text-right text-white/70">{total}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Filters and search */}
      <div className="flex flex-col gap-2 rounded-2xl border border-cream-line bg-panel p-3 xl:flex-row">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'All', reviews.length],
            ['waiting', 'Waiting', waiting],
            ['live', 'Live', live.length],
          ].map(([key, label, total]) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => setStatus(key)}
              className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors ${
                status === key
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              {label} ({total})
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, product or review"
            aria-label="Search reviews"
            className={`${SELECT} w-full !pl-10 !font-semibold`}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            aria-label="Stars"
            className={SELECT}
          >
            <option value="all">All stars</option>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} star
              </option>
            ))}
          </select>
          <select
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            aria-label="Product"
            className={`${SELECT} sm:max-w-[240px]`}
          >
            <option value="all">All products</option>
            {products.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-sm text-muted">
            Showing {shown.length} of {reviews.length}
          </p>
          <button
            type="button"
            onClick={clear}
            className="flex items-center gap-1.5 rounded-xl border border-cream-line bg-white px-3 py-2 text-xs font-bold text-ink hover:border-ink"
          >
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-14 text-center">
          <Star className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-display text-lg font-extrabold text-ink">
            {reviews.length ? 'No review matches' : 'No reviews yet'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {reviews.length
              ? 'Change the filters or the search.'
              : 'Reviews that signed in customers write on product pages appear here.'}
          </p>
        </div>
      ) : (
        <div>
          <div
            aria-hidden="true"
            className={`mb-2 hidden gap-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-muted xl:grid ${ROW_COLUMNS}`}
          >
            <span>Review</span>
            <span>Product</span>
            <span>Date</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          <ul className="space-y-2">
            {shown.map((review) => {
              const info = read(review)
              return (
                <li
                  key={review.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-panel p-3 shadow-xs transition-shadow hover:shadow-card xl:grid xl:items-center ${ROW_COLUMNS} ${
                    review.is_approved ? 'border-cream-line' : 'border-gold-bright'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-extrabold text-ink">{info.name}</span>
                      <Stars value={info.rating} />
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted">
                      {info.comment || 'No written review'}
                    </p>
                  </div>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-cream-line bg-cream">
                      <SmartImage src={info.image} alt="" sizes="40px" />
                    </span>
                    <span className="line-clamp-2 min-w-0 text-xs font-bold text-ink">
                      {info.product}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 xl:contents">
                    <span className="text-xs font-semibold text-muted">
                      {formatDate(review.created_at)}
                    </span>
                    <span className="flex flex-col items-start gap-1">
                      <Status approved={review.is_approved} />
                      {onHome.has(review.id) && (
                        <span className="flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-muted">
                          <Home className="h-3 w-3" />
                          Home page
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setOpenId(review.id)}
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </button>
                    <ApprovalButton
                      review={review}
                      busy={busyId === review.id}
                      onToggle={toggle}
                      className="flex-1 !px-3"
                    />
                    <button
                      type="button"
                      onClick={() => setToDelete(review)}
                      aria-label={`Delete review by ${info.name}`}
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

      {/* Only one popup at a time: the delete question replaces the review. */}
      {open && !toDelete && (
        <ReviewModal
          review={open}
          busy={busyId === open.id}
          onClose={() => setOpenId(null)}
          onToggle={toggle}
          onDelete={setToDelete}
        />
      )}

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-review-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="delete-review-title"
              className="mt-4 font-display text-lg font-extrabold text-ink"
            >
              Delete this review?
            </h2>
            <p className="mt-2 break-words text-sm text-muted">
              The review by {read(toDelete).name} will be gone for good. To only take it off the
              website, use Hide instead.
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
