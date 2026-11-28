'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ExternalLink,
  ImagePlus,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  Ruler,
  Save,
  Trash2,
} from 'lucide-react'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { updateSizeGuide } from '@/actions/admin/sizeGuide'
import {
  BANNER_TEXTS,
  DEFAULT_PAGE,
  MAX_NOTE,
  MAX_NOTE_TITLE,
  MAX_SIZE_ROWS,
  MEASUREMENTS,
} from '@/lib/sizeGuide'

const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const LABEL = 'mb-2 block text-sm font-extrabold text-ink'
const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-6'

const TABS = [
  ['sizes', 'Size Table'],
  ['banner', 'Top Banner'],
  ['picture', 'Picture and Note'],
]
const COLUMNS = [['size', 'Size'], ...MEASUREMENTS]
const EXAMPLES = { size: 'M', chest: '95 - 101', waist: '81 - 87', sleeve: '63' }

// Each row gets an id so typing stays in the right box after a row is removed.
let nextId = 0
const withIds = (guide) => ({
  ...guide,
  rows: guide.rows.map((row) => ({ ...row, id: ++nextId })),
})

function Picture({ title, hint, value, original, onChange, onError }) {
  return (
    <div className="rounded-2xl border border-cream-line bg-cream p-4">
      <p className="text-sm font-extrabold text-ink">{title}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      <div className="relative mt-3 h-56 overflow-hidden rounded-xl bg-white">
        <Image
          src={value}
          alt={`${title} preview`}
          fill
          unoptimized
          sizes="420px"
          className="object-contain"
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <ImageKitUploadWidget
          options={{
            maxFiles: 1,
            folder: 'sinetero/size-guide',
            clientAllowedFormats: ['png', 'webp', 'jpg', 'jpeg'],
          }}
          onSuccess={(result) => onChange(result.url)}
          onError={onError}
        >
          {({ open, isUploading }) => (
            <button
              type="button"
              onClick={() => open()}
              disabled={isUploading}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-50"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              {isUploading ? 'Uploading...' : 'Change Picture'}
            </button>
          )}
        </ImageKitUploadWidget>
        {value !== original && (
          <button
            type="button"
            onClick={() => onChange(original)}
            className="flex h-11 items-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink hover:border-ink"
          >
            <RotateCcw className="h-4 w-4" />
            Default
          </button>
        )}
      </div>
    </div>
  )
}

export default function SizeGuideForm({ initialGuide }) {
  const [guide, setGuide] = useState(() => withIds(initialGuide))
  const [tab, setTab] = useState('sizes')
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState(null)
  const [saving, startSaving] = useTransition()

  const set = (name, value) => {
    setMessage(null)
    setChanged(true)
    setGuide((current) => ({ ...current, [name]: value }))
  }

  const setCell = (id, name, value) =>
    set(
      'rows',
      guide.rows.map((row) => (row.id === id ? { ...row, [name]: value } : row))
    )

  const addRow = () =>
    set('rows', [...guide.rows, { id: ++nextId, size: '', chest: '', waist: '', sleeve: '' }])

  const uploadFailed = () => setMessage({ ok: false, text: 'Upload failed. Please try again.' })

  const save = (event) => {
    event.preventDefault()
    setMessage(null)
    startSaving(async () => {
      try {
        const result = await updateSizeGuide(guide)
        if (!result.success) {
          setMessage({ ok: false, text: result.error })
          // Size problems are fixed on the table tab.
          if (/size|row/i.test(result.error)) setTab('sizes')
          return
        }
        setGuide(withIds(result.guide))
        setChanged(false)
        setMessage({ ok: true, text: 'Saved. The size guide page is updated.' })
      } catch {
        setMessage({ ok: false, text: 'Could not save the size guide. Please try again.' })
      }
    })
  }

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
              <Ruler className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {guide.rows.length} {guide.rows.length === 1 ? 'size' : 'sizes'}
              </p>
              <p className="text-sm text-white/70">Change anything on the size guide page here.</p>
            </div>
          </div>
          <Link
            href="/size-guide"
            target="_blank"
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
          >
            <ExternalLink className="h-4 w-4" />
            View Page
          </Link>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Size guide"
        className="flex flex-wrap gap-2 rounded-2xl border border-cream-line bg-panel p-3"
      >
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors ${
              tab === key
                ? 'border-gold-bright bg-gold text-ink'
                : 'border-cream-line bg-white text-ink hover:border-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <fieldset disabled={saving}>
        {tab === 'sizes' && (
          <div className="grid animate-fade-in items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className={CARD}>
              <h2 className="font-display text-lg font-extrabold text-ink">Sizes</h2>
              <p className="mt-1 text-xs text-muted">
                Body measurements in centimetres. Type a number (63) or a range (95 - 101).
              </p>

              {guide.rows.length === 0 && (
                <p className="mt-4 rounded-2xl border border-dashed border-cream-line p-6 text-center text-sm text-muted">
                  No sizes yet. The page shows no table until you add one and save.
                </p>
              )}

              <ul className="mt-4 space-y-3">
                {guide.rows.map((row, i) => (
                  <li
                    key={row.id}
                    className="grid grid-cols-2 items-end gap-3 rounded-2xl border border-cream-line bg-cream p-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
                  >
                    {COLUMNS.map(([name, label]) => (
                      <label key={name} className="block min-w-0">
                        <span className="mb-1.5 block text-xs font-extrabold text-ink">{label}</span>
                        <input
                          value={row[name]}
                          onChange={(e) => setCell(row.id, name, e.target.value)}
                          placeholder={EXAMPLES[name]}
                          maxLength={name === 'size' ? 12 : 15}
                          required
                          className={`${INPUT} h-11 !px-3 text-center`}
                        />
                      </label>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          'rows',
                          guide.rows.filter((item) => item.id !== row.id)
                        )
                      }
                      aria-label={`Remove size ${row.size || i + 1}`}
                      title="Remove"
                      className="col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-3.5 text-xs font-bold text-red-600 hover:border-red-300 hover:bg-red-50 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sm:hidden">Remove</span>
                    </button>
                  </li>
                ))}
              </ul>

              {guide.rows.length < MAX_SIZE_ROWS && (
                <button
                  type="button"
                  onClick={addRow}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cream-line py-3 text-sm font-bold text-ink hover:border-gold-bright"
                >
                  <Plus className="h-4 w-4" />
                  Add Size
                </button>
              )}
            </div>

            {/* How the table looks on the page */}
            <div className={CARD}>
              <h2 className="font-display text-lg font-extrabold text-ink">Preview</h2>
              {guide.rows.length > 0 ? (
                <div className="mt-4 overflow-x-auto rounded-2xl border border-cream-line">
                  <table className="w-full text-center text-sm">
                    <thead className="bg-ink text-white">
                      <tr>
                        {COLUMNS.map(([name, label]) => (
                          <th key={name} scope="col" className="px-2 py-3 text-xs font-extrabold">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {guide.rows.map((row) => (
                        <tr key={row.id} className="border-t border-cream-line even:bg-cream">
                          <th scope="row" className="px-2 py-2.5">
                            <span className="inline-flex min-w-[48px] justify-center rounded-full bg-[#FFF0C7] px-2 py-1 text-xs font-extrabold text-ink">
                              {row.size || '–'}
                            </span>
                          </th>
                          {MEASUREMENTS.map(([name]) => (
                            <td key={name} className="whitespace-nowrap px-2 py-2.5 font-semibold text-ink">
                              {row[name] || '–'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted">The page says “Size chart coming soon”.</p>
              )}
              {(guide.note_title || guide.note) && (
                <p className="mt-3 flex items-start gap-3 rounded-2xl bg-[#FFF3D1] p-4 text-sm text-ink">
                  <Info className="mt-0.5 h-5 w-5 shrink-0" />
                  <span className="min-w-0 break-words">
                    {guide.note_title && <strong>{guide.note_title} </strong>}
                    {guide.note}
                  </span>
                </p>
              )}
            </div>
          </div>
        )}

        {tab === 'banner' && (
          <div className="grid animate-fade-in items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className={`${CARD} space-y-4`}>
              <h2 className="font-display text-lg font-extrabold text-ink">Banner Text</h2>
              {BANNER_TEXTS.map(([name, label, max]) => (
                <label key={name} className="block">
                  <span className={LABEL}>{label}</span>
                  <input
                    value={guide[name]}
                    onChange={(e) => set(name, e.target.value)}
                    maxLength={max}
                    className={`${INPUT} h-12`}
                  />
                </label>
              ))}
            </div>
            <div className={`${CARD} space-y-4`}>
              <div className="rounded-2xl bg-ink p-5 text-white">
                <p className="border-l-4 border-gold pl-3 text-[11px] font-extrabold uppercase tracking-[0.25em] text-gold-bright">
                  {guide.eyebrow}
                </p>
                <p className="mt-2 break-words font-display text-3xl font-extrabold">
                  {guide.title} <span className="text-gold-bright">{guide.accent}</span>
                </p>
                <p className="mt-2 break-words text-sm text-white/80">{guide.subtitle}</p>
              </div>
              <Picture
                title="Banner Picture"
                hint="Use a picture with the background removed."
                value={guide.banner_image}
                original={DEFAULT_PAGE.banner_image}
                onChange={(url) => set('banner_image', url)}
                onError={uploadFailed}
              />
            </div>
          </div>
        )}

        {tab === 'picture' && (
          <div className="grid animate-fade-in items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className={CARD}>
              <Picture
                title="Measuring Picture"
                hint="Shows where Chest, Waist and Sleeve are measured."
                value={guide.diagram_image}
                original={DEFAULT_PAGE.diagram_image}
                onChange={(url) => set('diagram_image', url)}
                onError={uploadFailed}
              />
            </div>
            <div className={`${CARD} space-y-4`}>
              <h2 className="font-display text-lg font-extrabold text-ink">Note below the table</h2>
              <label className="block">
                <span className={LABEL}>Heading</span>
                <input
                  value={guide.note_title}
                  onChange={(e) => set('note_title', e.target.value)}
                  placeholder="Between two sizes?"
                  maxLength={MAX_NOTE_TITLE}
                  className={`${INPUT} h-12`}
                />
              </label>
              <label className="block">
                <span className={LABEL}>
                  Text ({guide.note.length}/{MAX_NOTE})
                </span>
                <textarea
                  value={guide.note}
                  onChange={(e) => set('note', e.target.value)}
                  maxLength={MAX_NOTE}
                  rows={4}
                  className={`${INPUT} resize-y py-3 leading-relaxed`}
                />
              </label>
              <p className="text-xs text-muted">Leave both empty to hide the note.</p>
            </div>
          </div>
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
