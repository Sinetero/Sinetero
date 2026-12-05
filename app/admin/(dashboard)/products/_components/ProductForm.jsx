'use client'

import { useTransition, useActionState, useState, useEffect } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Package,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import Dropdown from '@/components/admin/Dropdown'
import { createProduct, updateProduct } from '@/actions/products'
import { AUDIENCES, sizesFor } from '@/lib/audience'
import SmartImage from '@/components/SmartImage'
import Overlay from '@/components/admin/Overlay'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { useToast } from '@/context/ToastContext'
import {
  CARD,
  ColorsPanel,
  HighlightsPanel,
  INPUT,
  LABEL,
  PanelTitle,
  SizeChartPanel,
} from './ProductFormPanels'

const TABS = [
  ['details', 'Details'],
  ['highlights', 'Highlights'],
  ['colors', 'Colours'],
  ['size', 'Size Chart'],
  ['search', 'Google Search'],
]

const BADGES = ['New Arrivals', 'Hot Bestseller', 'Trending', 'Exclusive']
// Dropdown choice that opens the text box; never saved.
const CUSTOM_BADGE = '__custom__'
const MAX_BADGE = 24
// These old category ids are badges now.
const BADGE_CATEGORIES = ['new-arrivals', 'bestseller', 'trending', 'exclusive']

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

// Older products saved short names such as "new" or "hot".
function savedBadge(badge) {
  if (!badge) return ''
  const value = badge.trim().toLowerCase()
  if (['new', 'new arrivals'].includes(value)) return 'New Arrivals'
  if (['hot', 'bestseller', 'hot bestseller'].includes(value)) {
    return 'Hot Bestseller'
  }
  if (value === 'trending') return 'Trending'
  if (value === 'exclusive') return 'Exclusive'
  return badge
}

function savedShortDescription(text) {
  if (!text) return ''
  try {
    if (text.startsWith('{')) return JSON.parse(text).bio || ''
  } catch {
    return text
  }
  return text.startsWith('[') ? '' : text
}

function SwitchField({ name, title, hint, defaultChecked }) {
  return (
    <label className="relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-cream-line bg-cream p-3.5">
      <span className="min-w-0">
        <span className="block text-sm font-extrabold text-ink">{title}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 rounded-full bg-ink/25 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/40"
      />
    </label>
  )
}

function PriceField({ id, name, label, value, onChange, required, placeholder }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">
          ₹
        </span>
        <input
          id={id}
          name={name}
          type="number"
          step="0.01"
          min="0"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${INPUT} h-12 !pl-8`}
        />
      </div>
    </div>
  )
}

export default function ProductForm({
  product,
  categories,
  initialJustCreated = false,
  hideBottomBar = false,
  onColorsChange,
  initialInformation = [],
}) {
  const isEditing = Boolean(product)
  const { showToast } = useToast()
  const [state, formAction] = useActionState(isEditing ? updateProduct : createProduct, {})
  const [pending, startTransition] = useTransition()

  const [tab, setTab] = useState('details')
  const [name, setName] = useState(product?.name || '')
  const [categoryId, setCategoryId] = useState(product?.category_id || '')
  const [audience, setAudience] = useState(product ? product.audience || 'unisex' : '')
  const [price, setPrice] = useState(product?.price?.toString() || '')
  const [mrp, setMrp] = useState(product?.oldPrice?.toString() || '')
  const [badge, setBadge] = useState(() => savedBadge(product?.badge))
  const [customBadge, setCustomBadge] = useState(
    () => Boolean(badge) && !BADGES.includes(badge)
  )
  const [imageUrl, setImageUrl] = useState(product?.featured_image_url || null)
  const [publicId, setPublicId] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [showCreated, setShowCreated] = useState(initialJustCreated)

  useEffect(() => {
    if (state.success) {
      showToast('Product saved.', 'success')
    } else if (state.error) {
      showToast(state.error, 'error')
      if (/size chart/i.test(state.error)) setTab('size')
    }
  }, [state, showToast])

  const categoryList = categories.filter((c) => !BADGE_CATEGORIES.includes(c.id))
  const categoryName = categories.find((c) => c.id === categoryId)?.name
  const discounted = Number(mrp) > Number(price) && Number(price) > 0
  const mrpTooLow = Boolean(mrp) && Boolean(price) && Number(mrp) < Number(price)
  const missing = [
    [name.trim(), 'name'],
    [categoryId, 'category'],
    [audience, 'who it is for'],
    [price, 'selling price'],
  ]
    .filter(([value]) => !value)
    .map(([, label]) => label)

  // Submitted by hand, so what was typed stays on screen if saving fails.
  const submit = (event) => {
    event.preventDefault()
    if (pending || uploading) return
    const form = event.currentTarget
    const invalid = form.querySelector('input:invalid, select:invalid, textarea:invalid')
    if (invalid) {
      // Open the tab holding the field before pointing at it.
      setTab(invalid.closest('[data-tab]')?.dataset.tab || 'details')
      setTimeout(() => invalid.reportValidity(), 50)
      return
    }
    const data = new FormData(form)
    startTransition(() => formAction(data))
  }

  const panel = (key) => (tab === key ? '' : 'hidden')

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
              <Package className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
                {isEditing ? 'Edit product' : 'New product'}
              </p>
              <h1 className="break-words font-display text-2xl font-extrabold">
                {name.trim() || 'Untitled product'}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/products"
              className="rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
            >
              All Products
            </Link>
            {isEditing && product.slug && (
              <a
                href={`/shop/${product.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
              >
                <ExternalLink className="h-4 w-4" />
                View in Store
              </a>
            )}
          </div>
        </div>
      </section>

      <form id="product-form" noValidate onSubmit={submit} className="space-y-4">
        {isEditing && <input type="hidden" name="id" value={product.id} />}

        {state.error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
          >
            {state.error}
          </p>
        )}

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-4">
            <div
              role="tablist"
              aria-label="Product sections"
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

            {/* All panels stay in the page so every value is saved. */}
            <div data-tab="details" className={`space-y-4 ${panel('details')}`}>
              <div className={`${CARD} space-y-4`}>
                <PanelTitle title="Basic details" />
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label htmlFor="product-name" className={LABEL}>
                      Product name
                    </label>
                    <input
                      id="product-name"
                      name="name"
                      required
                      maxLength={255}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Classic Logo Hoodie"
                      className={`${INPUT} h-12`}
                    />
                  </div>
                  <div>
                    <label htmlFor="product-category" className={LABEL}>
                      Category
                    </label>
                    <Dropdown
                      id="product-category"
                      name="category_id"
                      label="Category"
                      required
                      value={categoryId}
                      onChange={setCategoryId}
                      options={[
                        { value: '', label: 'Select a category' },
                        ...categoryList.map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                  </div>
                  <div>
                    <label htmlFor="product-audience" className={LABEL}>
                      For
                    </label>
                    <Dropdown
                      id="product-audience"
                      name="audience"
                      label="For"
                      required
                      value={audience}
                      onChange={setAudience}
                      options={[
                        { value: '', label: 'Select who it is for' },
                        ...AUDIENCES.map(([value, label]) => ({ value, label })),
                      ]}
                    />
                  </div>
                </div>
              </div>

              <div className={`${CARD} space-y-4`}>
                <PanelTitle
                  title={isEditing ? 'Price' : 'Price and stock'}
                  hint="MRP is shown crossed out when it is higher than the selling price."
                />
                <div
                  className={`grid gap-4 ${isEditing ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}
                >
                  <PriceField
                    id="product-price"
                    name="price"
                    label="Selling price"
                    value={price}
                    onChange={setPrice}
                    placeholder="1499"
                    required
                  />
                  <PriceField
                    id="product-old-price"
                    name="oldPrice"
                    label="MRP"
                    value={mrp}
                    onChange={setMrp}
                    placeholder="1999"
                  />
                  {!isEditing && (
                    <div>
                      <label htmlFor="product-initial-stock" className={LABEL}>
                        Stock for each size
                      </label>
                      <input
                        id="product-initial-stock"
                        name="initial_stock"
                        type="number"
                        min="0"
                        step="1"
                        defaultValue="10"
                        className={`${INPUT} h-12`}
                      />
                    </div>
                  )}
                </div>
                {mrpTooLow && (
                  <p className="text-sm font-semibold text-amber-700">
                    MRP is lower than the selling price, so it will not be shown.
                  </p>
                )}
                {!isEditing && (
                  <p className="text-sm text-muted">
                    Sizes {sizesFor(audience).join(', ')} are created for each colour. You can change
                    their stock later.
                  </p>
                )}
              </div>

              <div className={`${CARD} space-y-4`}>
                <PanelTitle title="Description" />
                <div>
                  <label htmlFor="product-short-description" className={LABEL}>
                    Short description
                  </label>
                  <textarea
                    id="product-short-description"
                    name="short_description"
                    rows={2}
                    maxLength={500}
                    defaultValue={savedShortDescription(product?.short_description)}
                    placeholder="Soft premium cotton hoodie with a modern fit."
                    className={`${INPUT} resize-y py-3 leading-relaxed`}
                  />
                  <p className="mt-1.5 text-xs text-muted">Shown just below the price.</p>
                </div>
                <div>
                  <label htmlFor="product-description" className={LABEL}>
                    Full description
                  </label>
                  <textarea
                    id="product-description"
                    name="description"
                    rows={7}
                    maxLength={5000}
                    defaultValue={product?.description || ''}
                    placeholder="Fabric, fit and how to style it."
                    className={`${INPUT} resize-y py-3 leading-relaxed`}
                  />
                </div>
              </div>
            </div>

            <div data-tab="highlights" className={panel('highlights')}>
              <HighlightsPanel product={product} information={initialInformation} />
            </div>
            <div data-tab="colors" className={panel('colors')}>
              <ColorsPanel product={product} onColorsChange={onColorsChange} />
            </div>
            <div data-tab="size" className={panel('size')}>
              <SizeChartPanel product={product} />
            </div>
            <div data-tab="search" className={panel('search')}>
              <div className={`${CARD} space-y-4`}>
                <PanelTitle
                  title="Google Search"
                  hint="Optional. Left empty, the product name is used."
                />
                <div>
                  <label htmlFor="seo-title" className={LABEL}>
                    Title in search results
                  </label>
                  <input
                    id="seo-title"
                    name="seo_title"
                    maxLength={200}
                    defaultValue={product?.seo_title || ''}
                    placeholder="Classic Logo Hoodie | SINETERO"
                    className={`${INPUT} h-12`}
                  />
                </div>
                <div>
                  <label htmlFor="seo-description" className={LABEL}>
                    Description in search results
                  </label>
                  <textarea
                    id="seo-description"
                    name="seo_description"
                    rows={3}
                    maxLength={500}
                    defaultValue={product?.seo_description || ''}
                    placeholder="About 150 characters about this product."
                    className={`${INPUT} resize-y py-3 leading-relaxed`}
                  />
                </div>
                <div>
                  <label htmlFor="seo-keywords" className={LABEL}>
                    Keywords, separated by commas
                  </label>
                  <input
                    id="seo-keywords"
                    name="seo_keywords"
                    defaultValue={product?.seo_keywords || ''}
                    placeholder="hoodie, streetwear, cotton"
                    className={`${INPUT} h-12`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Photo with a preview of the card, and where the product shows */}
          <aside className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <div className={`${CARD} !p-4`}>
              <p className={LABEL}>Cover photo and preview</p>
              <input type="hidden" name="image_url" value={imageUrl || ''} />
              <input type="hidden" name="cloudinary_public_id" value={publicId || ''} />
              <ImageKitUploadWidget
                options={{
                  maxFiles: 1,
                  folder: 'sinetero/products',
                  clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
                }}
                onSuccess={(result) => {
                  setImageUrl(result.url)
                  setPublicId(result.fileId || null)
                  setUploading(false)
                }}
                onOpen={() => setUploading(true)}
                onError={() => setUploading(false)}
                onClose={() => setUploading(false)}
              >
                {({ open, isUploading }) => {
                  const busy = uploading || isUploading
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => open()}
                        disabled={busy || pending}
                        aria-label={imageUrl ? 'Change cover photo' : 'Upload cover photo'}
                        className="group relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border-2 border-dashed border-cream-line bg-cream hover:border-gold-bright"
                      >
                        {imageUrl && <SmartImage src={imageUrl} alt="" sizes="360px" />}
                        <span
                          className={`absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm font-bold ${
                            imageUrl
                              ? `bg-ink/55 text-white ${busy ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`
                              : 'text-ink'
                          }`}
                        >
                          {busy ? (
                            <Loader2 className="h-7 w-7 animate-spin" />
                          ) : (
                            <ImagePlus className="h-7 w-7" />
                          )}
                          {busy ? 'Uploading...' : imageUrl ? 'Change Photo' : 'Upload Photo'}
                        </span>
                      </button>
                      {imageUrl && (
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() => open()}
                            disabled={busy || pending}
                            className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-ink text-xs font-bold text-white hover:bg-gold hover:text-ink disabled:opacity-50"
                          >
                            <ImagePlus className="h-4 w-4" />
                            Change
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setImageUrl(null)
                              setPublicId(null)
                            }}
                            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-red-600 hover:border-red-300"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </button>
                        </div>
                      )}
                    </>
                  )
                }}
              </ImageKitUploadWidget>

              <div className="mt-3 border-t border-cream-line pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-gold">
                    {categoryName || 'Category'}
                  </span>
                  {badge && (
                    <span className="rounded-full bg-[#FFF0C7] px-2 py-0.5 text-[11px] font-extrabold text-ink">
                      {badge}
                    </span>
                  )}
                </div>
                <p className="mt-1 break-words font-display text-base font-extrabold text-ink">
                  {name.trim() || 'Product name'}
                </p>
                <p className="mt-1">
                  <span className="font-display text-lg font-extrabold text-ink">
                    {money(price)}
                  </span>
                  {discounted && (
                    <span className="ml-2 text-sm text-muted line-through">{money(mrp)}</span>
                  )}
                </p>
              </div>
            </div>

            <div className={`${CARD} space-y-3 !p-4`}>
              <input type="hidden" name="is_active_submitted" value="true" />
              <SwitchField
                name="is_active"
                title="Show on website"
                hint="Customers can find and buy it."
                defaultChecked={product?.is_active ?? true}
              />
              <SwitchField
                name="is_featured"
                title="Featured"
                hint="Mark it as a featured product."
                defaultChecked={product?.is_featured ?? false}
              />
              <div>
                <label htmlFor="product-badge" className={LABEL}>
                  Badge
                </label>
                <input type="hidden" name="badge" value={badge} />
                <Dropdown
                  id="product-badge"
                  label="Badge"
                  value={customBadge ? CUSTOM_BADGE : badge}
                  onChange={(value) => {
                    setCustomBadge(value === CUSTOM_BADGE)
                    setBadge(value === CUSTOM_BADGE ? '' : value)
                  }}
                  options={[
                    { value: '', label: 'No badge' },
                    ...BADGES.map((value) => ({ value, label: value })),
                    { value: CUSTOM_BADGE, label: 'Custom badge' },
                  ]}
                />
                {customBadge && (
                  <input
                    type="text"
                    aria-label="Custom badge text"
                    value={badge}
                    maxLength={MAX_BADGE}
                    onChange={(e) => setBadge(e.target.value)}
                    // Enter must not save the whole product from here.
                    onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                    placeholder="e.g. Winter Special"
                    className={`${INPUT} mt-2 h-11`}
                  />
                )}
              </div>
            </div>
          </aside>
        </div>

        {!hideBottomBar && (
          <div className="sticky bottom-3 z-30 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
            <p
              role="status"
              className="text-center text-sm font-semibold text-muted sm:mr-auto sm:pl-2 sm:text-left"
            >
              {missing.length ? `Still needed: ${missing.join(', ')}.` : 'Ready to save.'}
            </p>
            <button
              type="submit"
              disabled={pending || uploading}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-50"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isEditing ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        )}
      </form>

      {showCreated && (
        <Overlay onClose={() => setShowCreated(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="created-title"
            className="relative w-full max-w-md rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowCreated(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <h2 id="created-title" className="mt-4 font-display text-xl font-extrabold text-ink">
              Product added
            </h2>
            <p className="mt-2 text-sm text-muted">
              Next, check the stock of each size and add more photos below.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link
                href="/admin/products"
                className="flex h-11 items-center justify-center rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink"
              >
                All Products
              </Link>
              <button
                type="button"
                onClick={() => setShowCreated(false)}
                className="h-11 rounded-xl bg-gold text-sm font-extrabold text-ink hover:bg-ink hover:text-white"
              >
                Continue
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
