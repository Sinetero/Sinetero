'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  ImagePlus,
  Loader2,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Trash2,
} from 'lucide-react'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { updateHeroBanners } from '@/actions/admin/heroBanners'
import { MAX_BANNERS, newBanner } from '@/lib/heroBanners'
import BannerPreview from './BannerPreview'

const INPUT =
  'w-full rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const LABEL = 'mb-2 block text-sm font-extrabold text-ink'
const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-5'
const ICON_TOOL =
  'flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-35'

// Each banner gets an id so the editor follows it when the order changes.
let nextId = 0
const withIds = (banners) => banners.map((banner) => ({ ...banner, id: ++nextId }))

const TEXTS = [
  ['eyebrow', 'Small label', 40],
  ['headline_top', 'Heading', 60],
  ['headline_accent', 'Heading, yellow part', 30],
]
const BUTTONS = [
  ['button_text', 'button_link', 'Yellow button'],
  ['secondary_button_text', 'secondary_button_link', 'Second button'],
]

function PhotoBox({ icon: Icon, title, hint, value, shape, folder, onChange, onError }) {
  return (
    <div className="rounded-2xl border border-cream-line bg-cream p-4">
      <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
        <Icon className="h-4 w-4" />
        {title}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      <div className={`relative mt-3 overflow-hidden rounded-xl bg-ink ${shape}`}>
        {value && (
          <Image
            src={value}
            alt={`${title} preview`}
            fill
            unoptimized
            sizes="520px"
            className="object-cover object-top"
          />
        )}
      </div>
      <ImageKitUploadWidget
        options={{ maxFiles: 1, folder, clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'] }}
        onSuccess={(result) => onChange(result.url)}
        onError={onError}
      >
        {({ open, isUploading }) => (
          <button
            type="button"
            onClick={() => open()}
            disabled={isUploading}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-50"
          >
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {isUploading ? 'Uploading...' : `Change ${title}`}
          </button>
        )}
      </ImageKitUploadWidget>
    </div>
  )
}

const TABS = [
  ['photos', 'Photos'],
  ['text', 'Text'],
  ['buttons', 'Buttons'],
  ['points', '3 Points'],
]

export default function BannerManager({ initialBanners, initialPoints }) {
  const [banners, setBanners] = useState(() => withIds(initialBanners))
  const [points, setPoints] = useState(initialPoints)
  const [tab, setTab] = useState('photos')
  const [selectedId, setSelectedId] = useState(() => banners[0].id)
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState(null)
  const [saving, startSaving] = useTransition()

  const index = Math.max(
    0,
    banners.findIndex((banner) => banner.id === selectedId)
  )
  const banner = banners[index]

  const edit = (change) => {
    setMessage(null)
    setChanged(true)
    setBanners(change)
  }

  const set = (name, value) => {
    const id = banner.id
    edit((list) => list.map((item) => (item.id === id ? { ...item, [name]: value } : item)))
  }

  const insert = (item) => {
    const added = { ...item, id: ++nextId }
    edit((list) => [...list, added])
    setSelectedId(added.id)
  }

  const move = (step) =>
    edit((list) => {
      const next = [...list]
      const [item] = next.splice(index, 1)
      next.splice(index + step, 0, item)
      return next
    })

  const remove = () => {
    if (!window.confirm(`Delete banner ${index + 1}? Save afterwards to apply it.`)) return
    const rest = banners.filter((item) => item.id !== banner.id)
    edit(() => rest)
    setSelectedId(rest[Math.max(0, index - 1)].id)
  }

  const setPoint = (i, name, value) => {
    setMessage(null)
    setChanged(true)
    setPoints((list) => list.map((item, n) => (n === i ? { ...item, [name]: value } : item)))
  }

  const uploadFailed = () => setMessage({ ok: false, text: 'Upload failed. Please try again.' })

  const save = (event) => {
    event.preventDefault()
    setMessage(null)
    startSaving(async () => {
      try {
        const result = await updateHeroBanners(
          banners.map(({ id, ...rest }) => rest),
          points
        )
        if (!result.success) {
          setMessage({ ok: false, text: result.error })
          return
        }
        const saved = withIds(result.banners)
        setBanners(saved)
        setPoints(result.points)
        setSelectedId(saved[Math.min(index, saved.length - 1)].id)
        setChanged(false)
        setMessage({ ok: true, text: 'Saved. The home page is updated.' })
      } catch {
        setMessage({ ok: false, text: 'Could not save the banners. Please try again.' })
      }
    })
  }

  const visible = banners.filter((item) => item.active).length

  return (
    <form onSubmit={save} className="space-y-4">
      {/* Step 1: which banner, with the Save button always in view */}
      <section className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold text-ink">1. Choose a banner</h2>
            <p
              role="status"
              className={`text-xs font-semibold ${
                message ? (message.ok ? 'text-emerald-600' : 'text-red-600') : 'text-muted'
              }`}
            >
              {message?.text ||
                (changed
                  ? 'You have unsaved changes.'
                  : visible === 0
                    ? 'All are hidden, so the original banner is shown.'
                    : `${visible} shown on the website.`)}
            </p>
          </div>
          <button
            type="submit"
            disabled={saving || !changed}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </button>
        </div>

        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
          {banners.map((item, i) => {
            const active = item.id === banner.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(item.id)}
                className={`w-36 shrink-0 rounded-2xl border-2 p-1.5 text-left transition-colors ${
                  active ? 'border-gold-bright bg-[#FFF3D1]' : 'border-cream-line bg-white'
                }`}
              >
                <span className="relative block aspect-[16/7] overflow-hidden rounded-xl bg-ink">
                  {item.desktop_image && (
                    <Image
                      src={item.desktop_image}
                      alt=""
                      fill
                      unoptimized
                      sizes="144px"
                      className={`object-cover object-top ${item.active ? '' : 'opacity-40'}`}
                    />
                  )}
                </span>
                <span className="mt-1.5 block truncate px-1 text-xs font-extrabold text-ink">
                  Banner {i + 1}
                  {item.active ? '' : ' (hidden)'}
                </span>
              </button>
            )
          })}
          {banners.length < MAX_BANNERS && (
            <button
              type="button"
              onClick={() => insert(newBanner())}
              disabled={saving}
              className="flex w-36 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-cream-line text-xs font-extrabold text-ink transition-colors hover:border-gold-bright hover:bg-[#FFF7E1]"
            >
              <Plus className="h-5 w-5" />
              Add Banner
            </button>
          )}
        </div>
      </section>

      {/* Step 2: edit on the left, see it on the right */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <fieldset disabled={saving} className={`${CARD} order-2 min-w-0 xl:order-1`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-ink">
              2. Edit banner {index + 1}
            </h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => move(-1)}
                disabled={index === 0}
                aria-label="Show this banner earlier"
                title="Show earlier"
                className={ICON_TOOL}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                disabled={index === banners.length - 1}
                aria-label="Show this banner later"
                title="Show later"
                className={ICON_TOOL}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => insert(banner)}
                disabled={banners.length >= MAX_BANNERS}
                aria-label="Copy this banner"
                title="Copy"
                className={ICON_TOOL}
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={banners.length === 1}
                aria-label="Delete this banner"
                title="Delete"
                className={`${ICON_TOOL} !text-red-600 hover:!border-red-300`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl bg-cream px-4 py-3 text-sm font-bold text-ink">
            <input
              type="checkbox"
              checked={Boolean(banner.active)}
              onChange={(e) => set('active', e.target.checked)}
              className="h-5 w-5 accent-[#FDB714]"
            />
            Show this banner on the website
          </label>

          <div role="tablist" aria-label="What to edit" className="mt-3 grid grid-cols-4 gap-1.5">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-xl border px-1 py-2.5 text-xs font-extrabold transition-colors ${
                  tab === key
                    ? 'border-gold-bright bg-gold text-ink'
                    : 'border-cream-line bg-white text-ink hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div role="tabpanel" className="mt-4 space-y-4">
            {tab === 'photos' && (
              <>
                <PhotoBox
                  icon={Monitor}
                  title="Desktop Photo"
                  hint="Wide, about 2560 × 960 px, person on the right."
                  value={banner.desktop_image}
                  shape="aspect-[8/3]"
                  folder="sinetero/hero-slides"
                  onChange={(url) => set('desktop_image', url)}
                  onError={uploadFailed}
                />
                <PhotoBox
                  icon={Smartphone}
                  title="Mobile Photo"
                  hint="1080 × 1350 px (4:5). Phones fit it to the screen, so the lower part may be cut or faded."
                  value={banner.mobile_image}
                  shape="mx-auto aspect-[4/5] max-w-[200px]"
                  folder="sinetero/hero-mobile"
                  onChange={(url) => set('mobile_image', url)}
                  onError={uploadFailed}
                />
              </>
            )}

            {tab === 'text' && (
              <>
                {TEXTS.map(([name, label, max]) => (
                  <label key={name} className="block">
                    <span className={LABEL}>{label}</span>
                    <input
                      value={banner[name] || ''}
                      onChange={(e) => set(name, e.target.value)}
                      maxLength={max}
                      className={`${INPUT} h-12`}
                    />
                  </label>
                ))}
                <label className="block">
                  <span className={LABEL}>Text under the heading</span>
                  <textarea
                    value={banner.subtitle || ''}
                    onChange={(e) => set('subtitle', e.target.value)}
                    maxLength={200}
                    rows={3}
                    className={`${INPUT} resize-y py-3`}
                  />
                </label>
              </>
            )}

            {tab === 'buttons' &&
              BUTTONS.map(([textName, linkName, label]) => (
                <div key={textName} className="rounded-2xl border border-cream-line bg-cream p-4">
                  <p className="text-sm font-extrabold text-ink">{label}</p>
                  <p className="mb-3 text-xs text-muted">Leave the text empty to hide it.</p>
                  <label className="block">
                    <span className={LABEL}>Text on the button</span>
                    <input
                      value={banner[textName] || ''}
                      onChange={(e) => set(textName, e.target.value)}
                      maxLength={30}
                      className={`${INPUT} h-12`}
                    />
                  </label>
                  <label className="mt-3 block">
                    <span className={LABEL}>Opens this page</span>
                    <input
                      value={banner[linkName] || ''}
                      onChange={(e) => set(linkName, e.target.value)}
                      maxLength={200}
                      placeholder="/shop"
                      className={`${INPUT} h-12`}
                    />
                  </label>
                </div>
              ))}

            {tab === 'points' && (
              <>
                <p className="rounded-xl bg-[#FFF3D1] px-4 py-3 text-xs font-bold text-ink">
                  These three points are the same on every banner.
                </p>
                {points.map((point, i) => (
                  <div key={i} className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className={LABEL}>Point {i + 1}</span>
                      <input
                        value={point.title}
                        onChange={(e) => setPoint(i, 'title', e.target.value)}
                        maxLength={24}
                        className={`${INPUT} h-12`}
                      />
                    </label>
                    <label className="block">
                      <span className={LABEL}>Small text</span>
                      <input
                        value={point.detail}
                        onChange={(e) => setPoint(i, 'detail', e.target.value)}
                        maxLength={24}
                        className={`${INPUT} h-12`}
                      />
                    </label>
                  </div>
                ))}
              </>
            )}
          </div>
        </fieldset>

        <div className="order-1 min-w-0 xl:sticky xl:top-0 xl:order-2">
          <BannerPreview banner={banner} points={points} />
        </div>
      </div>
    </form>
  )
}
