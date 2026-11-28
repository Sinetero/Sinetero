'use client'

// The parts of the product form that keep their own lists: highlights, colours
// and the size chart. Each one writes its value into hidden form fields.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { getAllSizeCharts } from '@/actions/size-charts'
import { parseProductColors } from '@/lib/productVariants'

export const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-6'
export const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
export const LABEL = 'mb-2 block text-sm font-extrabold text-ink'

const ADD_BUTTON =
  'flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-sm font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-40'
const SMALL_BUTTON =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cream-line bg-white text-ink hover:border-ink disabled:opacity-30'

export function PanelTitle({ title, hint }) {
  return (
    <div>
      <h2 className="font-display text-lg font-extrabold text-ink">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  )
}

// Adds the typed value on Enter without saving the whole product.
const onEnter = (action) => (event) => {
  if (event.key !== 'Enter') return
  event.preventDefault()
  action()
}

// ─── Highlights ─────────────────────────────────────────────

const PRESETS = [
  '100% Premium Cotton Blend',
  'Premium Cotton',
  'Modern Fit',
  'High-Density Puff Print',
  'Ribbed Collar & Hem',
  'Twin-Needle Reinforced Seams',
  'Pre-Shrunk Breathable Fabric',
]

// Highlights live in product_information; older products kept them elsewhere.
function savedHighlights(product, information) {
  const rows = information?.length ? information : product?.product_information || []
  const fromRows = rows
    .filter((item) => item.label === 'Key Feature' || item.label === 'Feature')
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((item) => item.value)
    .filter(Boolean)
  if (fromRows.length) return fromRows

  if (Array.isArray(product?.features) && product.features.length) return product.features

  try {
    const text = product?.short_description || ''
    if (text.startsWith('{') || text.startsWith('[')) {
      const parsed = JSON.parse(text)
      const list = Array.isArray(parsed) ? parsed : parsed.features
      if (Array.isArray(list)) return list
    }
  } catch {
    // plain text description
  }
  return []
}

export function HighlightsPanel({ product, information }) {
  const [items, setItems] = useState(() => savedHighlights(product, information))
  const [text, setText] = useState('')

  const add = (value) => {
    const clean = value.trim()
    if (clean && !items.includes(clean)) setItems([...items, clean])
  }
  const addTyped = () => {
    add(text)
    setText('')
  }
  const move = (index, step) => {
    const next = [...items]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    setItems(next)
  }

  return (
    <div className={`${CARD} space-y-4`}>
      <PanelTitle
        title="Highlights"
        hint="Short points shown with the product details, in this order."
      />
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onEnter(addTyped)}
          maxLength={120}
          placeholder="100% heavyweight cotton"
          aria-label="New highlight"
          className={`${INPUT} h-12`}
        />
        <button type="button" onClick={addTyped} disabled={!text.trim()} className={ADD_BUTTON}>
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => {
          const added = items.includes(preset)
          return (
            <button
              key={preset}
              type="button"
              onClick={() => add(preset)}
              disabled={added}
              className="flex items-center gap-1.5 rounded-full border border-cream-line bg-white px-3 py-1.5 text-xs font-bold text-ink hover:border-gold-bright disabled:opacity-40"
            >
              {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {preset}
            </button>
          )
        })}
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-cream-line p-5 text-center text-sm text-muted">
          No highlights yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-2xl border border-cream-line bg-cream p-2.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0C7] text-ink">
                <Check className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 break-words text-sm font-bold text-ink">{item}</span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={`Move ${item} up`}
                className={SMALL_BUTTON}
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1}
                aria-label={`Move ${item} down`}
                className={SMALL_BUTTON}
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setItems(items.filter((value) => value !== item))}
                aria-label={`Remove ${item}`}
                className={`${SMALL_BUTTON} !text-red-600`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input type="hidden" name="features_json" value={JSON.stringify(items)} />
    </div>
  )
}

// ─── Colours ────────────────────────────────────────────────

export function ColorsPanel({ product, onColorsChange }) {
  const [colors, setColors] = useState(() => parseProductColors(product?.color_name))
  const [name, setName] = useState('')
  const [hex, setHex] = useState('#0B1727')

  const taken = colors.some((c) => c.name.toLowerCase() === name.trim().toLowerCase())

  const update = (next) => {
    setColors(next)
    onColorsChange?.(JSON.stringify(next))
  }
  const add = () => {
    if (!name.trim() || taken) return
    update([...colors, { name: name.trim(), hex }])
    setName('')
  }

  return (
    <div className={`${CARD} space-y-4`}>
      <PanelTitle
        title="Colours"
        hint="Each colour gets its own photos and sizes. Leave empty for a single colour product."
      />
      <div className="flex flex-wrap gap-2">
        <input
          type="color"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          aria-label="Pick the colour"
          title="Pick the colour"
          className="h-12 w-14 shrink-0 cursor-pointer rounded-xl border border-cream-line bg-white p-1"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={onEnter(add)}
          maxLength={40}
          placeholder="Vintage Black"
          aria-label="Colour name"
          className={`${INPUT} h-12 flex-1`}
        />
        <button type="button" onClick={add} disabled={!name.trim() || taken} className={ADD_BUTTON}>
          <Plus className="h-4 w-4" />
          Add Colour
        </button>
      </div>
      {taken && <p className="text-sm font-semibold text-red-600">This colour is already added.</p>}

      {colors.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-cream-line p-5 text-center text-sm text-muted">
          No colours added.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-2">
          {colors.map((color) => (
            <li
              key={color.name}
              className="flex items-center gap-3 rounded-2xl border border-cream-line bg-cream p-2.5"
            >
              <span
                className="h-9 w-9 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: color.hex }}
              />
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">
                {color.name}
              </span>
              <button
                type="button"
                onClick={() => update(colors.filter((c) => c.name !== color.name))}
                aria-label={`Remove ${color.name}`}
                className={`${SMALL_BUTTON} !text-red-600`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input type="hidden" name="color_name" value={JSON.stringify(colors)} />
    </div>
  )
}

// ─── Size chart ─────────────────────────────────────────────

// 'default' follows the store's default chart, 'custom' is uploaded for this
// product only, anything else is the id of a saved chart.
function savedChoice(product) {
  if (!product) return 'default'
  if (product.size_chart_id) return product.size_chart_id
  const url = product.size_chart_image_url
  if (product.use_global_size_chart === false && url && url !== 'disabled') return 'custom'
  return 'default'
}

function savedChartImages(product) {
  if (!product || product.size_chart_image_url === 'disabled') return []
  if (product.size_chart_image_urls?.length) {
    const ids = product.size_chart_cloudinary_public_ids || []
    return product.size_chart_image_urls.map((url, i) => ({ url, publicId: ids[i] || null }))
  }
  if (!product.size_chart_image_url) return []
  return [
    {
      url: product.size_chart_image_url,
      publicId: product.size_chart_cloudinary_public_id || null,
    },
  ]
}

function ChartTile({ selected, onSelect, image, title, note }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-2xl border p-2 text-left transition-colors ${
        selected
          ? 'border-gold-bright bg-[#FFF3D1] ring-2 ring-gold-bright/30'
          : 'border-cream-line bg-white hover:border-ink'
      }`}
    >
      <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-cream">
        {image ? (
          <SmartImage src={image} alt="" sizes="200px" className="!object-contain p-1" />
        ) : (
          <span className="flex h-full items-center justify-center text-muted">
            <ImagePlus className="h-7 w-7" />
          </span>
        )}
        {selected && (
          <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-gold text-ink">
            <Check className="h-4 w-4" />
          </span>
        )}
      </span>
      <span className="mt-2 block truncate text-sm font-extrabold text-ink">{title}</span>
      <span className="block truncate text-xs text-muted">{note}</span>
    </button>
  )
}

export function SizeChartPanel({ product }) {
  const [enabled, setEnabled] = useState(
    () => !product || product.size_chart_image_url !== 'disabled'
  )
  const [choice, setChoice] = useState(() => savedChoice(product))
  const [images, setImages] = useState(() => savedChartImages(product))
  const [uploading, setUploading] = useState(false)
  // null while loading
  const [charts, setCharts] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    let active = true
    getAllSizeCharts()
      .then((result) => {
        if (!active) return
        setCharts(result.success ? result.data : [])
        setLoadFailed(!result.success)
      })
      .catch(() => {
        if (!active) return
        setCharts([])
        setLoadFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  const defaultChart = charts?.find((c) => c.is_global)
  const custom = enabled && choice === 'custom'

  const move = (index, step) => {
    const next = [...images]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    setImages(next)
  }

  return (
    <div className={`${CARD} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PanelTitle title="Size Chart" hint="Customers open it from the product page." />
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => setEnabled(!enabled)}
          className="flex items-center gap-2"
        >
          <span
            className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
              enabled ? 'justify-end bg-emerald-500' : 'justify-start bg-ink/25'
            }`}
          >
            <span className="h-5 w-5 rounded-full bg-white shadow" />
          </span>
          <span className="text-sm font-extrabold text-ink">{enabled ? 'Shown' : 'Off'}</span>
        </button>
      </div>

      {enabled && (
        <>
          {charts === null ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading charts...
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
              <ChartTile
                selected={choice === 'default'}
                onSelect={() => setChoice('default')}
                image={defaultChart?.image_url}
                title="Default chart"
                note={defaultChart?.name || 'No chart added yet'}
              />
              {charts
                .filter((c) => !c.is_global)
                .map((chart) => (
                  <ChartTile
                    key={chart.id}
                    selected={choice === chart.id}
                    onSelect={() => setChoice(chart.id)}
                    image={chart.image_url}
                    title={chart.name}
                    note={chart.is_active ? 'Saved chart' : 'Hidden chart'}
                  />
                ))}
              <ChartTile
                selected={choice === 'custom'}
                onSelect={() => setChoice('custom')}
                image={images[0]?.url}
                title="Own photos"
                note="Only for this product"
              />
            </div>
          )}
          {loadFailed && (
            <p role="alert" className="text-sm font-semibold text-red-600">
              Saved charts could not be loaded. Refresh the page to see them.
            </p>
          )}
          <p className="text-sm text-muted">
            Saved charts are managed on the{' '}
            <Link
              href="/admin/size-chart"
              target="_blank"
              prefetch={false}
              className="font-bold text-ink underline"
            >
              Size Chart page
            </Link>
            .
          </p>
        </>
      )}

      {custom && (
        <div className="space-y-3 border-t border-cream-line pt-4">
          <p className="text-sm font-extrabold text-ink">Photos for this product</p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
            {images.map((image, i) => (
              <li
                key={`${image.url}-${i}`}
                className="overflow-hidden rounded-2xl border border-cream-line bg-cream"
              >
                <div className="relative aspect-[3/4] bg-white">
                  <SmartImage
                    src={image.url}
                    alt={`Size chart photo ${i + 1}`}
                    sizes="200px"
                    className="!object-contain p-1"
                  />
                </div>
                <div className="flex justify-between gap-1.5 border-t border-cream-line p-2">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label={`Move photo ${i + 1} earlier`}
                    className={SMALL_BUTTON}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === images.length - 1}
                    aria-label={`Move photo ${i + 1} later`}
                    className={SMALL_BUTTON}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, index) => index !== i))}
                    aria-label={`Remove photo ${i + 1}`}
                    className={`${SMALL_BUTTON} !text-red-600`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
            <li>
              <ImageKitUploadWidget
                options={{
                  maxFiles: 1,
                  folder: 'sinetero/size-charts',
                  clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
                }}
                onSuccess={(result) => {
                  setImages((current) => [
                    ...current,
                    { url: result.url, publicId: result.fileId || null },
                  ])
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
                    disabled={uploading || isUploading}
                    className="flex h-full min-h-[150px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cream-line bg-white p-3 text-sm font-bold text-ink hover:border-gold-bright disabled:opacity-50"
                  >
                    {uploading || isUploading ? (
                      <Loader2 className="h-6 w-6 animate-spin" />
                    ) : (
                      <ImagePlus className="h-6 w-6" />
                    )}
                    {uploading || isUploading ? 'Uploading...' : 'Add Photo'}
                  </button>
                )}
              </ImageKitUploadWidget>
            </li>
          </ul>
        </div>
      )}

      <input
        type="hidden"
        name="use_global_size_chart"
        value={String(enabled && choice === 'default')}
      />
      <input
        type="hidden"
        name="size_chart_id"
        value={enabled && choice !== 'default' && choice !== 'custom' ? choice : ''}
      />
      <input
        type="hidden"
        name="size_chart_image_url"
        value={!enabled ? 'disabled' : custom ? images[0]?.url || '' : ''}
      />
      <input
        type="hidden"
        name="size_chart_cloudinary_public_id"
        value={custom ? images[0]?.publicId || '' : ''}
      />
      <input
        type="hidden"
        name="size_chart_image_urls"
        value={custom ? JSON.stringify(images.map((i) => i.url)) : '[]'}
      />
      <input
        type="hidden"
        name="size_chart_cloudinary_public_ids"
        value={custom ? JSON.stringify(images.map((i) => i.publicId || '')) : '[]'}
      />
    </div>
  )
}
