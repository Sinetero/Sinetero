'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Images,
  Loader2,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import {
  createOrUpdateLibraryChart,
  deleteSizeChart,
  getAllSizeCharts,
  setGlobalSizeChart,
} from '@/actions/size-charts'

const MAX_NAME = 60
const INPUT =
  'h-12 w-full rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const GOLD_BUTTON =
  'flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink'
const PLAIN_BUTTON =
  'flex h-11 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-ink disabled:opacity-50'

// All pictures of a saved chart (older rows only have image_url).
const chartImageUrls = (chart) =>
  chart.image_urls?.length ? chart.image_urls : [chart.image_url]

// A saved chart as the editor holds it. `chart` is left out for a new one.
const toEditor = (chart) => {
  if (!chart) return { id: null, isDefault: false, name: '', active: true, images: [] }
  const ids = chart.cloudinary_public_ids?.length
    ? chart.cloudinary_public_ids
    : [chart.cloudinary_public_id]
  return {
    id: chart.id,
    isDefault: Boolean(chart.is_global),
    name: chart.name,
    active: Boolean(chart.is_active),
    images: chartImageUrls(chart)
      .filter(Boolean)
      .map((url, i) => ({ url, publicId: ids[i] || null })),
  }
}

// Fixed time zone so the server and the browser print the same day.
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : ''

// Dimmed layer above the whole dashboard; a click outside the box closes it.
function Overlay({ onClose, children }) {
  if (typeof document === 'undefined') return null
  return createPortal(
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[999999] flex animate-fade-in items-center justify-center bg-ink/75 p-3 backdrop-blur-sm sm:p-5"
    >
      {children}
    </div>,
    document.body
  )
}

function Summary({ charts, onAdd }) {
  const defaultChart = charts.find((chart) => chart.is_global)
  const status = !charts.length
    ? ['bg-amber-400', 'Add your first chart. It becomes the default automatically.']
    : !defaultChart
      ? ['bg-red-400', 'No default chart is set.']
      : defaultChart.is_active
        ? ['bg-emerald-400', `“${defaultChart.name}” is the default on product pages.`]
        : ['bg-amber-400', `The default chart “${defaultChart.name}” is hidden.`]

  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
      <div
        aria-hidden="true"
        className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
            <Images className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold">
              {charts.length} {charts.length === 1 ? 'size chart' : 'size charts'}
            </p>
            <p className="mt-0.5 flex items-start gap-2 text-sm text-white/75">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${status[0]}`} />
              <span className="min-w-0 break-words">{status[1]}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink transition-colors hover:bg-white"
        >
          <Plus className="h-4 w-4" />
          Add Chart
        </button>
      </div>
    </section>
  )
}

function ChartCard({ chart, busy, settingDefault, onView, onEdit, onSetDefault, onDelete }) {
  const images = chartImageUrls(chart)

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-3xl border bg-panel shadow-xs transition-shadow hover:shadow-card ${
        chart.is_global ? 'border-gold-bright ring-2 ring-gold-bright/30' : 'border-cream-line'
      }`}
    >
      <button
        type="button"
        onClick={onView}
        aria-label={`View ${chart.name}`}
        className="group relative block aspect-[4/3] w-full overflow-hidden border-b border-cream-line bg-white"
      >
        <SmartImage
          src={images[0]}
          alt={chart.name}
          sizes="(max-width: 640px) 100vw, 420px"
          className="!object-contain p-3 transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/50 text-sm font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <ZoomIn className="h-5 w-5" />
          View
        </span>
        {chart.is_global && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-ink shadow-xs">
            <Star className="h-3.5 w-3.5 fill-ink" />
            Default
          </span>
        )}
        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">
            <Images className="h-3.5 w-3.5" />
            {images.length} photos
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div>
          <h2
            className="truncate font-display text-lg font-extrabold text-ink"
            title={chart.name}
          >
            {chart.name}
          </h2>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${
                chart.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {chart.is_active ? 'Visible' : 'Hidden'}
            </span>
            <span className="text-xs text-muted">Updated {formatDate(chart.updated_at)}</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-3 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          {!chart.is_global && (
            <>
              <button
                type="button"
                onClick={onSetDefault}
                disabled={busy}
                className="flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-cream-line bg-white px-3 text-xs font-bold text-ink transition-colors hover:border-gold-bright disabled:opacity-50"
              >
                {settingDefault ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Star className="h-4 w-4" />
                )}
                Set Default
              </button>
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Delete ${chart.name}`}
                title="Delete"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 transition-colors hover:border-red-300 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

function Editor({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (name, value) => {
    setError('')
    setForm((current) => ({ ...current, [name]: value }))
  }

  const move = (index, step) => {
    const images = [...form.images]
    const target = index + step
    ;[images[index], images[target]] = [images[target], images[index]]
    set('images', images)
  }

  const close = () => {
    if (!saving) onClose()
  }

  const save = async (event) => {
    event.preventDefault()
    if (!form.images.length) {
      setError('Please upload at least one photo.')
      return
    }

    const formData = new FormData()
    if (form.id) formData.set('id', form.id)
    formData.set('name', form.name.trim() || 'Custom Chart')
    formData.set('image_urls', JSON.stringify(form.images.map((image) => image.url)))
    formData.set(
      'cloudinary_public_ids',
      JSON.stringify(form.images.map((image) => image.publicId || ''))
    )
    if (form.active) formData.set('is_active', 'on')

    setSaving(true)
    setError('')
    try {
      const result = await createOrUpdateLibraryChart({}, formData)
      if (result.success) {
        await onSaved(form.id ? 'Chart updated.' : 'Chart added.')
        return
      }
      setError(result.error || 'Could not save the chart.')
    } catch {
      setError('Could not save the chart. Please try again.')
    }
    setSaving(false)
  }

  return (
    <Overlay onClose={close}>
      <form
        onSubmit={save}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chart-editor-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <h2 id="chart-editor-title" className="font-display text-lg font-extrabold">
            {form.id ? 'Edit Chart' : 'New Chart'}
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={saving}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-gold hover:text-ink disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-4 sm:p-5">
          <label className="block">
            <span className="mb-2 block text-sm font-extrabold text-ink">Chart name</span>
            <input
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Hoodie Size Chart"
              maxLength={MAX_NAME}
              disabled={saving}
              className={INPUT}
            />
          </label>

          <div>
            <p className="text-sm font-extrabold text-ink">Photos</p>
            <p className="mt-1 text-xs text-muted">
              The first photo is shown first. Use the arrows to change the order.
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {form.images.map((image, i) => (
                <li
                  key={`${image.url}-${i}`}
                  className="overflow-hidden rounded-2xl border border-cream-line bg-cream"
                >
                  <div className="relative aspect-[3/4] bg-white">
                    <SmartImage
                      src={image.url}
                      alt={`Chart photo ${i + 1}`}
                      sizes="220px"
                      className="!object-contain p-1"
                    />
                    <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-extrabold text-white">
                      {i + 1}
                    </span>
                  </div>
                  <div className="flex gap-1.5 border-t border-cream-line p-2">
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={saving || i === 0}
                      aria-label={`Move photo ${i + 1} earlier`}
                      className="flex h-9 flex-1 items-center justify-center rounded-lg border border-cream-line bg-white text-ink hover:border-ink disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={saving || i === form.images.length - 1}
                      aria-label={`Move photo ${i + 1} later`}
                      className="flex h-9 flex-1 items-center justify-center rounded-lg border border-cream-line bg-white text-ink hover:border-ink disabled:opacity-30"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          'images',
                          form.images.filter((_, index) => index !== i)
                        )
                      }
                      disabled={saving}
                      aria-label={`Remove photo ${i + 1}`}
                      className="flex h-9 flex-1 items-center justify-center rounded-lg border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}

              <li className={form.images.length ? '' : 'col-span-full'}>
                <ImageKitUploadWidget
                  options={{
                    maxFiles: 1,
                    folder: 'sinetero/size-charts',
                    clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
                  }}
                  onSuccess={(result) => {
                    const url = result.url || result.info?.secure_url
                    const publicId = result.fileId || result.info?.public_id || null
                    setError('')
                    setForm((current) => ({
                      ...current,
                      images: [...current.images, { url, publicId }],
                    }))
                    setUploading(false)
                  }}
                  onOpen={() => setUploading(true)}
                  onError={() => setUploading(false)}
                  onClose={() => setUploading(false)}
                >
                  {({ open, isUploading }) => (
                    <button
                      type="button"
                      onClick={() => open()}
                      disabled={saving || uploading || isUploading}
                      className="flex h-full min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cream-line bg-white p-3 text-ink transition-colors hover:border-gold-bright disabled:opacity-50"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF0C7]">
                        {uploading || isUploading ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <ImagePlus className="h-5 w-5" />
                        )}
                      </span>
                      <span className="text-sm font-bold">
                        {uploading || isUploading
                          ? 'Uploading...'
                          : form.images.length
                            ? 'Add Photo'
                            : 'Upload Photo'}
                      </span>
                    </button>
                  )}
                </ImageKitUploadWidget>
              </li>
            </ul>
          </div>

          <label className="relative flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-cream-line bg-cream p-4">
            <span className="min-w-0">
              <span className="block text-sm font-extrabold text-ink">Show on the website</span>
              <span className="mt-0.5 block text-xs text-muted">
                {form.isDefault && !form.active
                  ? 'While the default chart is hidden, another visible chart is shown instead.'
                  : 'Customers never see a hidden chart.'}
              </span>
            </span>
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => set('active', e.target.checked)}
              disabled={saving}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-ink/25 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/40"
            />
          </label>
        </div>

        <div className="shrink-0 border-t border-cream-line p-4">
          {error && (
            <p role="alert" className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} disabled={saving} className={PLAIN_BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={saving || uploading} className={GOLD_BUTTON}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {form.id ? 'Save Changes' : 'Add Chart'}
            </button>
          </div>
        </div>
      </form>
    </Overlay>
  )
}

function Viewer({ view, onStep, onClose }) {
  const { images, index, title } = view
  const many = images.length > 1

  return (
    <Overlay onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <h2 className="min-w-0 truncate font-display text-lg font-extrabold">
            {title}
            {many && (
              <span className="ml-2 text-sm font-semibold text-white/60">
                {index + 1} of {images.length}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-gold hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative h-[70vh] bg-white">
          <SmartImage
            key={images[index]}
            src={images[index]}
            alt={title}
            sizes="(max-width: 768px) 100vw, 768px"
            className="!object-contain p-3"
          />
          {many && (
            <>
              <button
                type="button"
                onClick={() => onStep(-1)}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-white hover:bg-gold hover:text-ink"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onStep(1)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-white hover:bg-gold hover:text-ink"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        <div className="flex shrink-0 justify-end border-t border-cream-line p-3">
          <a href={images[index]} target="_blank" rel="noopener noreferrer" className={PLAIN_BUTTON}>
            <ExternalLink className="h-4 w-4" />
            Open Original
          </a>
        </div>
      </div>
    </Overlay>
  )
}

export default function SizeChartManager({ initialCharts = [] }) {
  const [charts, setCharts] = useState(initialCharts)
  const [editor, setEditor] = useState(null)
  const [view, setView] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [settingId, setSettingId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  // The default chart is listed first.
  const ordered = [...charts].sort((a, b) => Number(b.is_global) - Number(a.is_global))

  const succeeded = (text) => setFeedback({ ok: true, text })
  const failed = (text) => setFeedback({ ok: false, text })

  const reload = async () => {
    const result = await getAllSizeCharts()
    if (result.success) setCharts(result.data)
  }

  const step = (direction) =>
    setView((current) =>
      current
        ? {
            ...current,
            index: (current.index + direction + current.images.length) % current.images.length,
          }
        : current
    )

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 4000)
    return () => clearTimeout(timer)
  }, [feedback])

  // Escape closes the viewer and the delete question; arrows turn the photos.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setView(null)
        if (!deleting) setToDelete(null)
      } else if (e.key === 'ArrowLeft') {
        step(-1)
      } else if (e.key === 'ArrowRight') {
        step(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deleting])

  const makeDefault = async (id) => {
    setSettingId(id)
    try {
      const result = await setGlobalSizeChart(id)
      if (result.success) succeeded('This chart is now the default.')
      else failed(result.error || 'Could not set the default chart.')
      await reload()
    } catch {
      failed('Could not set the default chart. Please try again.')
    }
    setSettingId(null)
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteSizeChart(toDelete.id)
      if (result.success) {
        setCharts((current) => current.filter((chart) => chart.id !== toDelete.id))
        succeeded('Size chart deleted.')
      } else {
        failed(result.error || 'Could not delete the chart.')
      }
    } catch {
      failed('Could not delete the chart. Please try again.')
    }
    setDeleting(false)
    setToDelete(null)
  }

  const saved = async (text) => {
    try {
      await reload()
      succeeded(text)
    } catch {
      failed('Saved, but the list could not be refreshed. Please reload the page.')
    }
    setEditor(null)
  }

  const add = () => setEditor(toEditor())

  return (
    <div className="space-y-4">
      <Summary charts={charts} onAdd={add} />

      {charts.length === 0 ? (
        <button
          type="button"
          onClick={add}
          className="flex w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-16 text-center transition-colors hover:border-gold-bright"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7] text-ink">
            <ImagePlus className="h-7 w-7" />
          </span>
          <span className="font-display text-lg font-extrabold text-ink">No size charts yet</span>
          <span className="text-sm text-muted">Upload a chart photo to show it on product pages.</span>
        </button>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
          {ordered.map((chart) => (
            <ChartCard
              key={chart.id}
              chart={chart}
              busy={Boolean(settingId)}
              settingDefault={settingId === chart.id}
              onView={() =>
                setView({ images: chartImageUrls(chart), index: 0, title: chart.name })
              }
              onEdit={() => setEditor(toEditor(chart))}
              onSetDefault={() => makeDefault(chart.id)}
              onDelete={() => setToDelete(chart)}
            />
          ))}
          <button
            type="button"
            onClick={add}
            className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-cream-line bg-panel text-ink transition-colors hover:border-gold-bright"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7]">
              <Plus className="h-7 w-7" />
            </span>
            <span className="font-display text-base font-extrabold">Add Chart</span>
          </button>
        </div>
      )}

      {editor && <Editor initial={editor} onClose={() => setEditor(null)} onSaved={saved} />}
      {view && <Viewer view={view} onStep={step} onClose={() => setView(null)} />}

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="chart-delete-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="chart-delete-title"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              Delete “{toDelete.name}”?
            </h2>
            <p className="mt-2 text-sm text-muted">
              This cannot be undone. Products that use this chart will show no size chart until you
              choose another one for them.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setToDelete(null)}
                disabled={deleting}
                className={PLAIN_BUTTON}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-extrabold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {feedback &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-4 left-1/2 z-[999999] flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white shadow-2xl"
          >
            {feedback.ok ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            )}
            <span className="min-w-0 flex-1 break-words">{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss"
              className="rounded-lg p-1 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>,
          document.body
        )}
    </div>
  )
}
