'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { updateShopBanner } from '@/actions/admin/shopBanner'
import { DEFAULT_SHOP_BANNER, MAX_BANNER_PHOTOS } from '@/lib/shopBanner'

// Only formats that can have a transparent background.
const UPLOAD_OPTIONS = {
  maxFiles: 1,
  folder: 'sinetero/shop-banner',
  clientAllowedFormats: ['png', 'webp'],
}

const TIPS = ['PNG or WebP', 'Background removed', 'About 1900 × 820 px', 'Changes every 5 seconds']

const ORDER_BUTTON =
  'flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-35'

export default function ShopBannerForm({ initialPhotos }) {
  const [photos, setPhotos] = useState(initialPhotos)
  const [saved, setSaved] = useState(initialPhotos)
  const [message, setMessage] = useState(null)
  const [saving, startSaving] = useTransition()

  const changed = JSON.stringify(photos) !== JSON.stringify(saved)

  const edit = (next) => {
    setMessage(null)
    setPhotos(next)
  }

  const move = (from, step) => {
    const next = [...photos]
    const [photo] = next.splice(from, 1)
    next.splice(from + step, 0, photo)
    edit(next)
  }

  const uploadFailed = () => setMessage({ ok: false, text: 'Upload failed. Please try again.' })

  const save = (list) => {
    setMessage(null)
    startSaving(async () => {
      try {
        const result = await updateShopBanner(list)
        if (!result.success) {
          setMessage({ ok: false, text: result.error })
          return
        }
        const shown = list.length ? list : DEFAULT_SHOP_BANNER
        setPhotos(shown)
        setSaved(shown)
        setMessage({ ok: true, text: 'Saved. The shop page now shows these photos.' })
      } catch {
        setMessage({ ok: false, text: 'Could not save the banner. Please try again.' })
      }
    })
  }

  return (
    <div className="space-y-4">
      {/* Guide */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
              Top of the shop page
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold">
              {photos.length} of {MAX_BANNER_PHOTOS} photos
            </p>
          </div>
          <Link
            href="/shop"
            target="_blank"
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
          >
            <ExternalLink className="h-4 w-4" />
            View Shop
          </Link>
        </div>
        <ul className="relative mt-4 flex flex-wrap gap-2">
          {TIPS.map((tip) => (
            <li
              key={tip}
              className="flex items-center gap-2 rounded-full bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold"
            >
              <Check className="h-3.5 w-3.5 text-gold-bright" strokeWidth={3} />
              {tip}
            </li>
          ))}
        </ul>
      </section>

      {/* Photos */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,360px),1fr))] gap-4">
        {photos.map((url, i) => (
          <div
            key={`${url}-${i}`}
            className="overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-xs"
          >
            <div className="relative aspect-[1894/816] overflow-hidden bg-ink">
              <div
                aria-hidden="true"
                className="absolute -bottom-12 -right-8 h-28 w-28 rounded-full bg-gold/90"
              />
              <Image
                src={url}
                alt={`Banner photo ${i + 1}`}
                fill
                unoptimized
                sizes="560px"
                className="object-contain object-bottom"
              />
              <span className="absolute left-3 top-3 flex h-9 min-w-9 items-center justify-center rounded-full bg-gold px-2 font-display text-sm font-extrabold text-ink">
                {i + 1}
              </span>
            </div>

            <div className="flex items-center gap-2 p-3">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0 || saving}
                aria-label={`Show photo ${i + 1} earlier`}
                title="Show earlier"
                className={ORDER_BUTTON}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === photos.length - 1 || saving}
                aria-label={`Show photo ${i + 1} later`}
                title="Show later"
                className={ORDER_BUTTON}
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <ImageKitUploadWidget
                options={UPLOAD_OPTIONS}
                onSuccess={(result) => {
                  setMessage(null)
                  setPhotos((list) => list.map((item, n) => (n === i ? result.url : item)))
                }}
                onError={uploadFailed}
              >
                {({ open, isUploading }) => (
                  <button
                    type="button"
                    onClick={() => open()}
                    disabled={saving || isUploading}
                    className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-ink text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-50"
                  >
                    {isUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Change
                  </button>
                )}
              </ImageKitUploadWidget>

              <button
                type="button"
                onClick={() => edit(photos.filter((_, n) => n !== i))}
                disabled={saving}
                aria-label={`Remove photo ${i + 1}`}
                title="Remove"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-35"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {photos.length < MAX_BANNER_PHOTOS && (
          <ImageKitUploadWidget
            options={UPLOAD_OPTIONS}
            onSuccess={(result) => {
              setMessage(null)
              // New photo first; a full list is left as it is.
              setPhotos((list) => (list.length < MAX_BANNER_PHOTOS ? [result.url, ...list] : list))
            }}
            onError={uploadFailed}
          >
            {({ open, isUploading }) => (
              <button
                type="button"
                onClick={() => open()}
                disabled={saving || isUploading}
                className="group flex min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-cream-line bg-panel text-ink transition-colors hover:border-gold-bright hover:bg-[#FFF7E1] disabled:opacity-50"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0C7] text-[#9A6400] group-hover:bg-gold group-hover:text-ink">
                  {isUploading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <ImagePlus className="h-6 w-6" />
                  )}
                </span>
                <span className="text-sm font-extrabold">
                  {isUploading ? 'Uploading...' : 'Add Photo'}
                </span>
                {photos.length === 0 && (
                  <span className="px-4 text-xs text-muted">
                    No photos. Saving now brings back the default photos.
                  </span>
                )}
              </button>
            )}
          </ImageKitUploadWidget>
        )}
      </div>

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
          type="button"
          onClick={() => save([])}
          disabled={saving}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink transition-colors hover:border-ink disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Use Default Photos
        </button>
        <button
          type="button"
          onClick={() => save(photos)}
          disabled={saving || !changed}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </button>
      </div>
    </div>
  )
}
