'use client'

import { useMemo, useRef, useState, useEffect, useTransition } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Mail,
  Package,
  Play,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react'
import { VideoUploadButton } from '@/components/admin/VideoUploadButton'
import {
  createShoppableVideo,
  deleteShoppableVideo,
  moveShoppableVideo,
  toggleShoppableVideo,
  updateShoppableVideo,
  updateVideoSectionSettings,
} from '@/actions/admin/shoppableVideos'
import { MAX_SHOPPABLE_VIDEOS, VIDEO_SECTION_PLACEMENTS } from '@/lib/shoppableVideos'

// ── helpers ───────────────────────────────────────────────────────────────────

// Icon for the homepage section each placement slot comes after.
const PLACEMENT_ICONS = {
  after_hero: ImageIcon,
  after_trust_bar: ShieldCheck,
  before_products: LayoutGrid,
  after_products: TrendingUp,
  after_oversized: Shirt,
  after_why: Sparkles,
  after_stories: Users,
  after_reviews: Star,
  after_newsletter: Mail,
}

const inputClass =
  'h-11 w-full rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const LABEL = 'mb-2 block text-sm font-extrabold text-ink'
const CARD = 'rounded-3xl border border-cream-line bg-panel p-5 shadow-xs sm:p-6'
const PRIMARY =
  'flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink'
const SMALL_BUTTON =
  'flex h-9 w-9 items-center justify-center rounded-xl border border-cream-line bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-35'
const TABS = [
  ['videos', 'Videos'],
  ['settings', 'Heading and Position'],
]

// Cap how many rows the product dropdown renders at once — with a large
// catalog, listing everything makes the list slow to scroll and hard to
// scan. Typing narrows it down like any search.
const MAX_VISIBLE_PRODUCTS = 40
const DROPDOWN_HEIGHT = 288

// ── Searchable Product Picker ─────────────────────────────────────────────────

function ProductSearchSelect({ products, value, onChange, placeholder = 'Search products…' }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState(null)
  const [mounted, setMounted] = useState(false)
  const containerRef = useRef(null)
  const inputRef = useRef(null)
  const dropdownRef = useRef(null)
  const selected = products.find((p) => p.id === value)

  useEffect(() => {
    setMounted(true)
  }, [])

  const updateCoords = () => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const gap = 8
    const edge = 12
    const below = window.innerHeight - rect.bottom - gap - edge
    const above = rect.top - gap - edge
    const upwards = below < DROPDOWN_HEIGHT && above > below
    // Wide enough to read the names, but always inside the screen.
    const width = Math.min(Math.max(rect.width, 300), window.innerWidth - edge * 2)
    setCoords({
      left: Math.max(edge, Math.min(rect.left, window.innerWidth - width - edge)),
      width,
      maxHeight: Math.max(120, Math.min(DROPDOWN_HEIGHT, upwards ? above : below)),
      ...(upwards ? { bottom: window.innerHeight - rect.top + gap } : { top: rect.bottom + gap }),
    })
  }

  // Keep the portal glued to the trigger while open (scroll / resize can move it)
  useEffect(() => {
    if (!open) return
    updateCoords()
    const onScrollOrResize = () => updateCoords()
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [open])

  // Close when clicking outside (trigger AND the portaled dropdown)
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      const target = e.target
      if (containerRef.current?.contains(target)) return
      if (dropdownRef.current?.contains(target)) return
      setOpen(false)
      setQuery('')
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const filtered = useMemo(
    () =>
      query.trim()
        ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
        : products,
    [query, products]
  )
  const visible = filtered.slice(0, MAX_VISIBLE_PRODUCTS)
  const hiddenCount = filtered.length - visible.length

  const openDropdown = () => {
    updateCoords()
    setOpen(true)
    inputRef.current?.focus()
  }

  const close = (keepValue = false) => {
    setOpen(false)
    if (!keepValue) setQuery('')
  }

  return (
    <div ref={containerRef} className="relative">
      <div
        className="flex h-11 items-center gap-2 rounded-xl border border-cream-line bg-white px-3 cursor-text focus-within:border-gold-bright focus-within:ring-4 focus-within:ring-gold-bright/20"
        onClick={openDropdown}
      >
        <Search className="w-4 h-4 text-ink/40 shrink-0" />
        <input
          ref={inputRef}
          value={open ? query : selected?.name || ''}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            updateCoords()
          }}
          onFocus={openDropdown}
          placeholder={placeholder}
          className="flex-1 !bg-transparent text-sm text-ink focus:outline-none min-w-0"
          readOnly={!open}
        />
        {value ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onChange('')
              setQuery('')
              close()
            }}
            className="p-0.5 text-ink/40 hover:text-ink rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <ChevronDown
            className={`w-4 h-4 text-ink/40 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        )}
      </div>

      {/* Portal straight to <body> with fixed positioning — escapes every local
          stacking context on the page, so it can never render behind a sibling. */}
      {mounted &&
        open &&
        coords &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed bg-panel border border-cream-line rounded-xl shadow-2xl shadow-black/10 overflow-y-auto overscroll-contain divide-y divide-cream-line/70 animate-fade-in"
            style={{ ...coords, zIndex: 2147483647 }}
          >
            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <Package className="w-5 h-5 text-ink/20 mx-auto mb-1.5" />
                <p className="text-sm text-ink/40">No products found</p>
              </div>
            ) : (
              <>
                {hiddenCount > 0 && (
                  <div className="sticky top-0 px-4 py-2 text-[11px] font-semibold text-ink/40 bg-cream-deep/95 backdrop-blur-sm">
                    Showing {visible.length} of {filtered.length} — keep typing to narrow down
                  </div>
                )}
                {visible.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onMouseDown={(e) => {
                      // mousedown fires before blur, so we use it to prevent the input losing focus before we register the click
                      e.preventDefault()
                      onChange(p.id)
                      close(true)
                    }}
                    className={`w-full text-left px-4 py-3 text-sm transition-colors flex items-center gap-2.5 ${
                      value === p.id
                        ? 'bg-gold-soft text-gold font-semibold'
                        : 'text-ink/80 hover:bg-cream-deep'
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-4 h-4 shrink-0 rounded-full transition-colors ${
                        value === p.id ? 'bg-gold text-ink' : ''
                      }`}
                    >
                      {value === p.id && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                    </span>
                    <span className="truncate">{p.name}</span>
                    {p.price != null && (
                      <span
                        className={`ml-auto text-xs shrink-0 ${value === p.id ? 'text-gold/70' : 'text-ink/40'}`}
                      >
                        ₹{Number(p.price).toLocaleString('en-IN')}
                      </span>
                    )}
                  </button>
                ))}
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export function VideoSectionManager({ initialVideos, products, initialSettings }) {
  const router = useRouter()
  const [videos, setVideos] = useState(initialVideos)
  const [settings, setSettings] = useState(initialSettings)

  // ── Add Video form state ──
  const [newProductId, setNewProductId] = useState('')
  const [newTitle, setNewTitle] = useState('')

  // ── Existing video drafts ──
  const [drafts, setDrafts] = useState(
    Object.fromEntries(
      initialVideos.map((v) => [v.id, { title: v.title || '', productId: v.product_id || '' }])
    )
  )

  const [isPending, startTransition] = useTransition()
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [tab, setTab] = useState('videos')
  const [error, setError] = useState(null)

  // ── Video preview modal ──
  const [previewVideo, setPreviewVideo] = useState(null)

  useEffect(() => {
    if (!previewVideo) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewVideo(null)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [previewVideo])

  const run = (action, onDone) => {
    setError(null)
    startTransition(async () => {
      const res = await action()
      if (res.success === false) {
        setError(res.error || 'Something went wrong.')
        return
      }
      onDone?.()
    })
  }

  const handleUploaded = (result) => {
    run(
      () =>
        createShoppableVideo({
          videoUrl: result.url,
          posterUrl: result.posterUrl,
          externalUrl: null,
          title: newTitle,
          productId: newProductId || null,
        }),
      () => {
        setNewTitle('')
        setNewProductId('')
        router.refresh()
        window.location.reload()
      }
    )
  }

  const saveSettings = () => {
    setSettingsSaved(false)
    run(
      () => updateVideoSectionSettings({ ...settings }),
      () => {
        setSettingsSaved(true)
        setTimeout(() => setSettingsSaved(false), 2500)
      }
    )
  }

  const saveVideo = (id) => {
    const draft = drafts[id]
    if (!draft) return
    run(
      () => updateShoppableVideo(id, { title: draft.title, productId: draft.productId || null }),
      () => {
        const product = products.find((p) => p.id === draft.productId) || null
        setVideos((prev) =>
          prev.map((v) =>
            v.id === id
              ? { ...v, title: draft.title || null, product_id: draft.productId || null, product }
              : v
          )
        )
      }
    )
  }

  const toggle = (video) =>
    run(
      () => toggleShoppableVideo(video.id, !video.is_active),
      () =>
        setVideos((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, is_active: !video.is_active } : v))
        )
    )

  const move = (id, direction) =>
    run(
      () => moveShoppableVideo(id, direction),
      () => {
        setVideos((prev) => {
          const index = prev.findIndex((v) => v.id === id)
          const target = direction === 'up' ? index - 1 : index + 1
          if (index === -1 || target < 0 || target >= prev.length) return prev
          const next = [...prev]
          ;[next[index], next[target]] = [next[target], next[index]]
          return next
        })
      }
    )

  const remove = (id) => {
    if (!confirm('Delete this video from the homepage section?')) return
    run(
      () => deleteShoppableVideo(id),
      () => setVideos((prev) => prev.filter((v) => v.id !== id))
    )
  }

  const liveCount = videos.filter((v) => v.is_active && v.product_id).length

  const placement = VIDEO_SECTION_PLACEMENTS.find((p) => p.value === settings.placement)

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
              Shoppable videos on the home page
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold">
              {liveCount} of {MAX_SHOPPABLE_VIDEOS} live
            </p>
            {placement && (
              <p className="mt-1 text-sm text-white/70">Shown after {placement.after}.</p>
            )}
          </div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
          >
            <ExternalLink className="h-4 w-4" />
            View Home Page
          </a>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700"
        >
          <X className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Video section"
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
            {key === 'videos' ? ` (${videos.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'settings' && (
        <section className={`${CARD} animate-fade-in space-y-5`}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Heading (optional)</span>
              <input
                className={inputClass}
                maxLength={80}
                value={settings.title}
                onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                placeholder="e.g. Shop the Look"
              />
            </label>
            <label className="block">
              <span className={LABEL}>Sub-heading (optional)</span>
              <input
                className={inputClass}
                maxLength={200}
                value={settings.subtitle}
                onChange={(e) => setSettings({ ...settings, subtitle: e.target.value })}
                placeholder="e.g. Watch it, love it, wear it."
              />
            </label>
            <label className="block md:col-span-2">
              <span className={LABEL}>Instagram link (shows a Follow button)</span>
              <input
                type="url"
                className={inputClass}
                maxLength={200}
                value={settings.instagramUrl}
                onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                placeholder="https://www.instagram.com/sinetero"
              />
            </label>
          </div>

          <fieldset>
            <legend className={LABEL}>Show the videos after</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-3">
              {VIDEO_SECTION_PLACEMENTS.map(({ value, after }) => {
                const Icon = PLACEMENT_ICONS[value] || Video
                const selected = settings.placement === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSettings({ ...settings, placement: value })}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-gold-bright bg-[#FFF3D1]'
                        : 'border-cream-line bg-white hover:border-gold-bright'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        selected ? 'bg-gold text-ink' : 'bg-cream-deep text-ink'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-bold text-ink">{after}</span>
                    {selected && <Check className="h-4 w-4 shrink-0 text-ink" strokeWidth={3} />}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="flex justify-end border-t border-cream-line pt-4">
            <button type="button" onClick={saveSettings} disabled={isPending} className={PRIMARY}>
              {settingsSaved && <Check className="h-4 w-4" />}
              {settingsSaved ? 'Saved' : 'Save Settings'}
            </button>
          </div>
        </section>
      )}

      {tab === 'videos' && (
        <div className="animate-fade-in space-y-4">
          {/* Add */}
          <section className={CARD}>
            <h2 className="font-display text-lg font-extrabold text-ink">Add Video</h2>
            <span className="mt-2 block h-1 w-12 rounded-full bg-gold" />
            <p className="mt-3 text-xs text-muted">
              MP4, WebM or MOV, up to 50 MB. Short upright clips (9:16) look best.
            </p>

            {videos.length >= MAX_SHOPPABLE_VIDEOS ? (
              <p className="mt-4 rounded-xl bg-[#FFF3D1] p-3 text-sm font-bold text-ink">
                You have {MAX_SHOPPABLE_VIDEOS} videos. Delete one to add another.
              </p>
            ) : (
              <div className="mt-4 grid items-end gap-4 lg:grid-cols-[1fr_1fr_auto]">
                <div>
                  <span className={LABEL}>Product in the video</span>
                  <ProductSearchSelect
                    products={products}
                    value={newProductId}
                    onChange={setNewProductId}
                  />
                </div>
                <label className="block">
                  <span className={LABEL}>Caption (optional)</span>
                  <input
                    className={inputClass}
                    maxLength={80}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Shown on the video card"
                  />
                </label>
                <VideoUploadButton onSuccess={handleUploaded}>
                  {({ open, isUploading, progress }) => (
                    <button
                      type="button"
                      onClick={() => {
                        if (!newProductId) {
                          setError('Select the product first.')
                          return
                        }
                        setError(null)
                        open()
                      }}
                      disabled={isUploading || isPending}
                      className={PRIMARY}
                    >
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      {isUploading ? `Uploading ${progress}%` : 'Upload Video'}
                    </button>
                  )}
                </VideoUploadButton>
              </div>
            )}
          </section>

          {/* Videos */}
          {videos.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-4 py-12 text-center">
              <Video className="mx-auto h-10 w-10 text-muted" />
              <p className="mt-3 font-display text-lg font-extrabold text-ink">No videos yet</p>
              <p className="mt-1 text-sm text-muted">
                Upload one above to show this section on the home page.
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,430px),1fr))] items-start gap-4">
              {videos.map((video, index) => {
                const draft = drafts[video.id] || { title: '', productId: '' }
                const dirty =
                  draft.title !== (video.title || '') ||
                  draft.productId !== (video.product_id || '')

                return (
                  <li key={video.id} className="rounded-3xl border border-cream-line bg-panel p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-sm font-extrabold text-white">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={video.is_active}
                        onClick={() => toggle(video)}
                        disabled={isPending}
                        className={`flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-extrabold disabled:opacity-50 ${
                          video.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-cream-deep text-muted'
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full bg-current" />
                        {video.is_active ? 'Shown' : 'Hidden'}
                      </button>
                      <span className="ml-auto flex gap-2">
                        <button
                          type="button"
                          onClick={() => move(video.id, 'up')}
                          disabled={isPending || index === 0}
                          aria-label="Move up"
                          className={SMALL_BUTTON}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(video.id, 'down')}
                          disabled={isPending || index === videos.length - 1}
                          aria-label="Move down"
                          className={SMALL_BUTTON}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(video.id)}
                          disabled={isPending}
                          aria-label="Delete video"
                          className={`${SMALL_BUTTON} !text-red-600 hover:!border-red-300`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </span>
                    </div>

                    {!video.product && (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#FFF3D1] p-2.5 text-xs font-bold text-ink">
                        <Package className="h-4 w-4 shrink-0" />
                        Choose a product, otherwise this video is not shown.
                      </p>
                    )}

                    <div className="mt-4 flex gap-4">
                      <div className="relative aspect-[9/16] w-28 shrink-0 self-start overflow-hidden rounded-2xl bg-ink sm:w-32">
                        <video
                          src={video.video_url ?? undefined}
                          poster={video.poster_url || undefined}
                          className="h-full w-full object-cover"
                          muted
                          playsInline
                          preload="metadata"
                        />
                        {video.video_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewVideo({
                                url: video.video_url,
                                poster: video.poster_url,
                                title:
                                  video.product?.name || video.title || `Video ${index + 1}`,
                              })
                            }
                            aria-label="Play video"
                            className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors hover:bg-black/40"
                          >
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold text-ink">
                              <Play className="h-5 w-5 fill-current" />
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-3">
                        <div>
                          <span className={LABEL}>Product</span>
                          <ProductSearchSelect
                            products={products}
                            value={draft.productId}
                            onChange={(id) =>
                              setDrafts({ ...drafts, [video.id]: { ...draft, productId: id } })
                            }
                            placeholder="Search products"
                          />
                        </div>
                        <label className="block">
                          <span className={LABEL}>Caption (optional)</span>
                          <input
                            className={inputClass}
                            maxLength={80}
                            value={draft.title}
                            onChange={(e) =>
                              setDrafts({
                                ...drafts,
                                [video.id]: { ...draft, title: e.target.value },
                              })
                            }
                            placeholder="Shown on the video"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => saveVideo(video.id)}
                          disabled={!dirty || isPending}
                          className={`${PRIMARY} mt-auto`}
                        >
                          <Check className="h-4 w-4" />
                          Save
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {isPending && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-xl sm:bottom-6 sm:right-6"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          Saving...
        </div>
      )}

      {/* Large preview */}
      {previewVideo &&
        createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in sm:p-8"
            style={{ zIndex: 2147483647 }}
            onClick={() => setPreviewVideo(null)}
          >
            <div
              className="relative w-full max-w-xs overflow-hidden rounded-2xl bg-black shadow-2xl sm:max-w-sm md:max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="absolute right-2.5 top-2.5 z-10 rounded-full bg-black/60 p-1.5 text-white transition-colors hover:bg-black/80"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
              <video
                src={previewVideo.url}
                poster={previewVideo.poster || undefined}
                className="aspect-[9/16] max-h-[75vh] w-full bg-black object-contain"
                controls
                autoPlay
                playsInline
              />
              <div className="truncate bg-black px-4 py-2.5 text-xs font-semibold text-white">
                {previewVideo.title}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
