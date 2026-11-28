'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  MessageSquareQuote,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { updateTestimonials } from '@/actions/admin/testimonials'
import { MAX_TESTIMONIALS, TESTIMONIAL_LIMITS } from '@/lib/testimonials'

const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const LABEL = 'mb-2 block text-sm font-extrabold text-ink'
const SMALL_BUTTON =
  'flex h-9 w-9 items-center justify-center rounded-xl border border-cream-line bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-35'

const UPLOAD_OPTIONS = { maxFiles: 1, folder: 'sinetero/testimonials' }

// Each entry gets an id so typing stays in the right box after reordering.
let nextId = 0
const withIds = (data) => ({
  ...data,
  items: data.items.map((item) => ({ ...item, id: ++nextId })),
})

// Tap a star to choose the rating.
function StarPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Stars" className="flex h-12 items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
          onClick={() => onChange(star)}
          className="rounded-lg p-0.5 transition-transform hover:scale-110"
        >
          <Star
            className={`h-7 w-7 ${
              star <= value ? 'fill-gold-bright text-gold-bright' : 'fill-gray-200 text-gray-200'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

export default function TestimonialsForm({ initial }) {
  const [data, setData] = useState(() => withIds(initial))
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState(null)
  const [saving, startSaving] = useTransition()

  const edit = (change) => {
    setMessage(null)
    setChanged(true)
    setData(change)
  }

  const setItem = (id, name, value) =>
    edit((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, [name]: value } : item)),
    }))

  const move = (from, step) =>
    edit((current) => {
      const items = [...current.items]
      const [item] = items.splice(from, 1)
      items.splice(from + step, 0, item)
      return { ...current, items }
    })

  const add = () => {
    const item = { id: ++nextId, name: '', place: '', text: '', image: '', rating: 5 }
    // New ones go on top, where the button is.
    edit((current) => ({ ...current, items: [item, ...current.items] }))
  }

  const remove = (item) => {
    if (item.text.trim() && !window.confirm(`Delete the testimonial of ${item.name || 'this customer'}?`)) {
      return
    }
    edit((current) => ({
      ...current,
      items: current.items.filter((entry) => entry.id !== item.id),
    }))
  }

  const save = (event) => {
    event.preventDefault()
    setMessage(null)
    startSaving(async () => {
      try {
        const result = await updateTestimonials(data)
        if (!result.success) {
          setMessage({ ok: false, text: result.error })
          return
        }
        setData(withIds(result.testimonials))
        setChanged(false)
        setMessage({ ok: true, text: 'Saved. The home page now shows these.' })
      } catch {
        setMessage({ ok: false, text: 'Could not save the testimonials. Please try again.' })
      }
    })
  }

  const total = data.items.length
  const average = total
    ? (data.items.reduce((sum, item) => sum + item.rating, 0) / total).toFixed(1)
    : null
  const full = total >= MAX_TESTIMONIALS

  return (
    <form onSubmit={save} className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink">
              <MessageSquareQuote className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {total} of {MAX_TESTIMONIALS}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-white/70">
                {average ? (
                  <>
                    Average {average}
                    <Star className="h-4 w-4 fill-gold-bright text-gold-bright" />
                  </>
                ) : (
                  'The section is hidden until you add one.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={add}
            disabled={full || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-extrabold text-ink transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Testimonial
          </button>
        </div>
      </section>

      <fieldset disabled={saving} className="space-y-4">
        <div className="rounded-3xl border border-cream-line bg-panel p-5 shadow-xs">
          <label className="block">
            <span className={LABEL}>Section heading on the home page</span>
            <input
              value={data.title}
              onChange={(e) => edit((current) => ({ ...current, title: e.target.value }))}
              maxLength={TESTIMONIAL_LIMITS.title}
              placeholder="Testimonials"
              className={`${INPUT} h-12`}
            />
          </label>
        </div>

        {total === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-4 py-12 text-center">
            <MessageSquareQuote className="mx-auto h-10 w-10 text-muted" />
            <p className="mt-3 font-display text-lg font-extrabold text-ink">No testimonials yet</p>
            <p className="mt-1 text-sm text-muted">
              Use Add Testimonial. Add only what real customers said.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] items-start gap-4">
            {data.items.map((item, i) => (
              <li
                key={item.id}
                className="rounded-3xl border border-cream-line bg-panel p-5 shadow-xs focus-within:border-gold-bright"
              >
                {/* Photo, order and delete */}
                <div className="flex items-center gap-3 border-b border-cream-line pb-4">
                  <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold font-display text-xl font-extrabold uppercase text-ink">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={`Photo of ${item.name || 'customer'}`}
                        fill
                        unoptimized
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      item.name.trim().charAt(0) || i + 1
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-base font-extrabold text-ink">
                      {item.name || 'New testimonial'}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <ImageKitUploadWidget
                        options={UPLOAD_OPTIONS}
                        onSuccess={(result) => setItem(item.id, 'image', result.url)}
                        onError={() =>
                          setMessage({ ok: false, text: 'Upload failed. Please try again.' })
                        }
                      >
                        {({ open, isUploading }) => (
                          <button
                            type="button"
                            onClick={() => open()}
                            disabled={isUploading}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A6400] hover:underline disabled:opacity-50"
                          >
                            {isUploading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <ImagePlus className="h-3.5 w-3.5" />
                            )}
                            {item.image ? 'Change photo' : 'Add photo'}
                          </button>
                        )}
                      </ImageKitUploadWidget>
                      {item.image && (
                        <button
                          type="button"
                          onClick={() => setItem(item.id, 'image', '')}
                          className="inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <span className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label={`Move testimonial ${i + 1} earlier`}
                      title="Show earlier"
                      className={SMALL_BUTTON}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === total - 1}
                      aria-label={`Move testimonial ${i + 1} later`}
                      title="Show later"
                      className={SMALL_BUTTON}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      aria-label={`Delete testimonial ${i + 1}`}
                      title="Delete"
                      className={`${SMALL_BUTTON} !text-red-600 hover:!border-red-300`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className={LABEL}>Customer name</span>
                    <input
                      value={item.name}
                      onChange={(e) => setItem(item.id, 'name', e.target.value)}
                      maxLength={TESTIMONIAL_LIMITS.name}
                      required
                      placeholder="Name"
                      className={`${INPUT} h-12`}
                    />
                  </label>
                  <label className="block">
                    <span className={LABEL}>City (optional)</span>
                    <input
                      value={item.place}
                      onChange={(e) => setItem(item.id, 'place', e.target.value)}
                      maxLength={TESTIMONIAL_LIMITS.place}
                      placeholder="City"
                      className={`${INPUT} h-12`}
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <span className={LABEL}>Rating</span>
                  <StarPicker
                    value={item.rating}
                    onChange={(rating) => setItem(item.id, 'rating', rating)}
                  />
                </div>

                <label className="mt-3 block">
                  <span className="mb-2 flex items-baseline justify-between gap-3">
                    <span className="text-sm font-extrabold text-ink">What they said</span>
                    <span className="text-[11px] text-muted">
                      {item.text.length}/{TESTIMONIAL_LIMITS.text}
                    </span>
                  </span>
                  <textarea
                    value={item.text}
                    onChange={(e) => setItem(item.id, 'text', e.target.value)}
                    maxLength={TESTIMONIAL_LIMITS.text}
                    rows={4}
                    required
                    placeholder="Their message"
                    className={`${INPUT} resize-y py-3 leading-relaxed`}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      {/* Save */}
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
        <p
          role="status"
          className={`text-center text-sm font-semibold sm:mr-auto sm:pl-2 sm:text-left ${
            message ? (message.ok ? 'text-emerald-600' : 'text-red-600') : 'text-muted'
          }`}
        >
          {message?.text || (changed ? 'You have unsaved changes.' : 'No changes yet.')}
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
