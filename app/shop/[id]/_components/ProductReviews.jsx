'use client'

import { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogIn, MessageSquarePlus, Star } from 'lucide-react'
import { submitReview } from '@/actions/reviews'
import { createClient } from '@/lib/supabase/client'

const MAX_COMMENT = 1000
const CARD = 'rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-7'

function Stars({ value, className = 'h-4 w-4', empty = 'fill-gray-200 text-gray-200' }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${className} ${
            star <= Math.round(value) ? 'fill-gold-bright text-gold-bright' : empty
          }`}
        />
      ))}
    </span>
  )
}

export default function ProductReviews({
  productId,
  initialReviews = [],
  currentUser: initialUser = null,
}) {
  const pathname = usePathname()
  const [currentUser, setCurrentUser] = useState(initialUser)
  const [rating, setRating] = useState(5)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState('')
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState(null)

  useEffect(() => {
    if (initialUser) {
      setCurrentUser(initialUser)
      return
    }

    try {
      const supabase = createClient()
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          const userName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split('@')[0] ||
            'Customer'
          setCurrentUser({ id: user.id, name: userName })
        } else {
          setCurrentUser(null)
        }
      })
    } catch (e) {
      console.error(e)
    }
  }, [initialUser])

  const handleSubmit = (e) => {
    e.preventDefault()
    setMessage(null)

    if (!comment.trim()) {
      setMessage({ type: 'error', text: 'Please write a brief review.' })
      return
    }

    startTransition(async () => {
      const formData = new FormData()
      formData.append('product_id', productId)
      formData.append('rating', rating.toString())
      formData.append('comment', comment.trim())

      try {
        const result = await submitReview(undefined, formData)
        if (result?.error) {
          setMessage({ type: 'error', text: result.error })
          return
        }
        setMessage({
          type: 'success',
          text: 'Thank you! Your review will appear once it is approved.',
        })
        setComment('')
        setRating(5)
      } catch {
        setMessage({ type: 'error', text: 'Failed to submit review. Please try again.' })
      }
    })
  }

  const total = initialReviews.length
  // No average is shown until somebody has reviewed the product.
  const average = total
    ? initialReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / total
    : 0
  const spread = [5, 4, 3, 2, 1].map((stars) => [
    stars,
    initialReviews.filter((r) => Math.round(Number(r.rating)) === stars).length,
  ])

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        {/* Score */}
        <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-card sm:p-8">
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
            <div className="shrink-0 text-center">
              <p className="font-display text-6xl font-extrabold leading-none text-gold-bright">
                {total ? average.toFixed(1) : '–'}
              </p>
              <div className="mt-3 flex justify-center">
                <Stars value={average} className="h-5 w-5" empty="fill-white/20 text-white/20" />
              </div>
              <p className="mt-2 text-sm font-semibold text-white/75">
                {total} {total === 1 ? 'Review' : 'Reviews'}
              </p>
            </div>

            <ul className="flex-1 space-y-2">
              {spread.map(([stars, count]) => (
                <li key={stars} className="flex items-center gap-3 text-sm font-bold">
                  <span className="flex w-8 items-center gap-1">
                    {stars}
                    <Star className="h-3.5 w-3.5 fill-gold-bright text-gold-bright" />
                  </span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <span
                      className="block h-full rounded-full bg-gold"
                      style={{ width: total ? `${(count / total) * 100}%` : 0 }}
                    />
                  </span>
                  <span className="w-6 text-right text-white/70">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Reviews */}
        {total === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-white px-5 py-10 text-center">
            <p className="font-display text-xl font-extrabold text-ink">No reviews yet</p>
            <p className="mt-2 text-sm text-muted">
              Be the first to share how this piece fits and feels.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {initialReviews.map((review) => {
              const reviewer = review.profiles?.full_name || 'Customer'
              const text = review.comment || review.review_text || ''
              return (
                <li key={review.id} className={CARD}>
                  <div className="flex items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold font-display text-lg font-extrabold uppercase text-ink">
                      {reviewer.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-extrabold text-ink">{reviewer}</p>
                      <Stars value={Number(review.rating) || 0} />
                    </div>
                    <time dateTime={review.created_at} className="shrink-0 text-xs text-muted">
                      {new Date(review.created_at).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </time>
                  </div>
                  {text && (
                    <p className="mt-4 whitespace-pre-line break-words leading-relaxed text-ink/80">
                      {text}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Writing a review needs a signed-in customer */}
      <div className={CARD}>
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0C7] text-gold">
            <MessageSquarePlus className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <div>
            <h3 className="font-display text-xl font-extrabold text-ink">Write a Review</h3>
            <p className="text-sm text-muted">Reviews appear after approval.</p>
          </div>
        </div>

        {currentUser ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <fieldset>
              <legend className="mb-2 text-sm font-bold text-ink">Your rating</legend>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    aria-pressed={rating === star}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        (hoveredRating || rating) >= star
                          ? 'fill-gold-bright text-gold-bright'
                          : 'fill-gray-200 text-gray-200'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-1 text-sm font-extrabold text-ink">
                  {hoveredRating || rating} / 5
                </span>
              </div>
            </fieldset>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-ink">Your review</span>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                maxLength={MAX_COMMENT}
                required
                placeholder="Share details about the fit, fabric and comfort..."
                className="w-full resize-none rounded-2xl border border-border bg-cream px-4 py-3 text-sm text-ink placeholder:text-muted focus:border-gold-bright focus:bg-white focus:outline-none"
              />
              <span className="mt-1 block text-right text-xs text-muted">
                {comment.length} / {MAX_COMMENT}
              </span>
            </label>

            {message && (
              <p
                role="status"
                className={`animate-fade-in rounded-2xl border p-3 text-sm font-semibold ${
                  message.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-xl bg-gold py-3.5 font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? 'Submitting...' : 'Submit Review'}
            </button>

            <p className="truncate text-center text-xs text-muted">
              Posting as <strong className="text-ink">{currentUser.name || 'Customer'}</strong>
            </p>
          </form>
        ) : (
          <div className="mt-5 rounded-2xl bg-cream p-5 text-center">
            <p className="text-sm text-ink/80">Log in to share your review of this product.</p>
            <Link
              href={`/login?redirect=${encodeURIComponent(pathname)}`}
              prefetch={false}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gold px-8 py-3 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
            >
              <LogIn className="h-4 w-4" />
              Log In
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
