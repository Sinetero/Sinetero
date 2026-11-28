'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Boxes,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Overlay from '@/components/admin/Overlay'
import { deleteProduct } from '@/actions/products'
import { setProductVisibility } from '@/actions/admin/productQuickEdit'
import { LOW_STOCK, selectDisplayVariant } from '@/lib/productVariants'
import { useToast } from '@/context/ToastContext'
import StockEditor from './StockEditor'

const VIEW_KEY = 'sinetero-admin-products-view'
const ROW_COLUMNS = 'xl:grid-cols-[minmax(0,1fr)_116px_124px_100px_264px]'
const SELECT =
  'h-11 min-w-0 rounded-xl border border-cream-line bg-white px-3 text-sm font-bold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`
const coverOf = (product) =>
  product.featured_image_url || product.product_images?.[0]?.image_url || '/images/fallback.svg'

// The price a customer sees, and the crossed out price when it is higher.
function priceOf(product) {
  const variant = selectDisplayVariant(product.product_variants)
  const price = variant?.price ?? Number(product.price || 0)
  const mrp = Number(variant?.original_price ?? product.oldPrice) || 0
  return { price, mrp: mrp > price ? mrp : null }
}

function stockOf(product) {
  const sizes = (product.product_variants || []).filter((v) => v.is_active !== false)
  const total = sizes.reduce((sum, v) => sum + (Number(v.stock_quantity) || 0), 0)
  const low = sizes.filter((v) => (Number(v.stock_quantity) || 0) <= LOW_STOCK).length
  const lowText = low ? `${low} ${low === 1 ? 'size' : 'sizes'} low` : 'All sizes fine'

  if (!sizes.length) {
    return { total, restock: true, tone: 'bad', label: 'No sizes', note: 'Add sizes to sell' }
  }
  if (!total) {
    return { total, restock: true, tone: 'bad', label: 'Out of stock', note: lowText }
  }
  return {
    total,
    restock: low > 0,
    tone: low ? 'warn' : 'good',
    label: `${total} in stock`,
    note: lowText,
  }
}

const TONES = {
  good: 'bg-emerald-100 text-emerald-700',
  warn: 'bg-amber-100 text-amber-800',
  bad: 'bg-red-100 text-red-700',
}

const STATUS = {
  all: { label: 'All Products', icon: Package, match: () => true },
  live: { label: 'Live on Website', icon: Eye, match: (p) => p.is_active },
  hidden: { label: 'Hidden', icon: EyeOff, match: (p) => !p.is_active },
  restock: { label: 'Need Restock', icon: TriangleAlert, match: (p) => stockOf(p).restock },
}

const SORTS = {
  newest: ['Newest first', (a, b) => String(b.created_at).localeCompare(String(a.created_at))],
  oldest: ['Oldest first', (a, b) => String(a.created_at).localeCompare(String(b.created_at))],
  name: ['Name A to Z', (a, b) => a.name.localeCompare(b.name)],
  cheap: ['Price: low to high', (a, b) => priceOf(a).price - priceOf(b).price],
  costly: ['Price: high to low', (a, b) => priceOf(b).price - priceOf(a).price],
  stock: ['Lowest stock first', (a, b) => stockOf(a).total - stockOf(b).total],
}

function Price({ product }) {
  const { price, mrp } = priceOf(product)
  return (
    <p className="whitespace-nowrap">
      <span className="font-display text-base font-extrabold text-ink">{money(price)}</span>
      {mrp && <span className="ml-1.5 text-xs text-muted line-through">{money(mrp)}</span>}
    </p>
  )
}

function Stock({ product, onOpen }) {
  const stock = stockOf(product)
  return (
    <button
      type="button"
      onClick={onOpen}
      title="Update stock"
      className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold-bright/40"
    >
      <span
        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${TONES[stock.tone]}`}
      >
        {stock.label}
      </span>
      <span className="mt-1 block text-xs text-muted">{stock.note}</span>
    </button>
  )
}

function LiveSwitch({ product, busy, saving, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(product.is_active)}
      aria-label={`Show ${product.name} on the website`}
      onClick={onToggle}
      disabled={busy}
      className="flex items-center gap-2 disabled:opacity-60"
    >
      <span
        className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          product.is_active ? 'justify-end bg-emerald-500' : 'justify-start bg-ink/25'
        }`}
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white shadow">
          {saving && <Loader2 className="h-3 w-3 animate-spin text-ink" />}
        </span>
      </span>
      <span className="text-xs font-extrabold text-ink">
        {product.is_active ? 'Live' : 'Hidden'}
      </span>
    </button>
  )
}

function Actions({ product, onStock, onDelete }) {
  const icon =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white transition-colors'
  return (
    <div className="flex gap-2">
      <Link
        href={`/admin/products/${product.id}/edit`}
        prefetch={false}
        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-2 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
      >
        <Pencil className="h-4 w-4" />
        Edit
      </Link>
      <button
        type="button"
        onClick={onStock}
        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-cream-line bg-white px-2 text-xs font-bold text-ink transition-colors hover:border-gold-bright"
      >
        <Boxes className="h-4 w-4" />
        Stock
      </button>
      <Link
        href={`/shop/${product.slug || product.id}`}
        target="_blank"
        prefetch={false}
        aria-label={`View ${product.name} in the store`}
        title="View in store"
        className={`${icon} text-ink hover:border-ink`}
      >
        <ExternalLink className="h-4 w-4" />
      </Link>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${product.name}`}
        title="Delete"
        className={`${icon} text-red-600 hover:border-red-300 hover:bg-red-50`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}

function Tags({ product }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-extrabold uppercase tracking-wider text-gold">
        {product.categories?.name || 'No category'}
      </span>
      {product.badge && (
        <span className="rounded-full bg-[#FFF0C7] px-2 py-0.5 text-[11px] font-extrabold text-ink">
          {product.badge}
        </span>
      )}
      {product.is_featured && (
        <span className="flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-extrabold text-white">
          <Star className="h-3 w-3 fill-gold-bright text-gold-bright" />
          Featured
        </span>
      )}
    </div>
  )
}

export default function ProductCatalogManager({
  initialProducts = [],
  categories = [],
  initialStatus = 'all',
}) {
  const { showToast } = useToast()
  const [products, setProducts] = useState(initialProducts)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [badge, setBadge] = useState('all')
  const [status, setStatus] = useState(initialStatus)
  const [sort, setSort] = useState('newest')
  const [view, setView] = useState('list')
  const [savingId, setSavingId] = useState(null)
  const [stockId, setStockId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // The chosen layout is remembered in this browser.
  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === 'grid') setView('grid')
    } catch {
      // storage is not available
    }
  }, [])

  const chooseView = (next) => {
    setView(next)
    try {
      localStorage.setItem(VIEW_KEY, next)
    } catch {
      // storage is not available
    }
  }

  const badges = [...new Set(products.map((p) => p.badge).filter(Boolean))].sort()
  const query = search.trim().toLowerCase()
  const shown = products
    .filter(
      (p) =>
        STATUS[status].match(p) &&
        (category === 'all' || p.category_id === category) &&
        (badge === 'all' || (badge === 'none' ? !p.badge : p.badge === badge)) &&
        (!query ||
          [p.name, p.slug, p.categories?.name, p.badge].some((value) =>
            value?.toLowerCase().includes(query)
          ))
    )
    .sort(SORTS[sort][1])

  const filtered = Boolean(query) || category !== 'all' || badge !== 'all' || status !== 'all'
  const clear = () => {
    setSearch('')
    setCategory('all')
    setBadge('all')
    setStatus('all')
  }

  const change = (id, values) =>
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...values } : p)))

  const toggleLive = async (product) => {
    const visible = !product.is_active
    setSavingId(product.id)
    try {
      const result = await setProductVisibility(product.id, visible)
      if (result.success) {
        change(product.id, { is_active: visible })
        showToast(`${product.name} is ${visible ? 'live on the website' : 'hidden'}.`, 'success')
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not save. Please try again.', 'error')
    }
    setSavingId(null)
  }

  const stockSaved = (id, changes) => {
    const quantities = new Map(changes.map((item) => [item.id, item.quantity]))
    setProducts((list) =>
      list.map((p) =>
        p.id === id
          ? {
              ...p,
              product_variants: p.product_variants.map((v) =>
                quantities.has(v.id) ? { ...v, stock_quantity: quantities.get(v.id) } : v
              ),
            }
          : p
      )
    )
    setStockId(null)
    showToast('Stock updated.', 'success')
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteProduct(toDelete.id)
      if (result?.error) {
        showToast(`Could not delete: ${result.error}`, 'error')
      } else {
        setProducts((list) => list.filter((p) => p.id !== toDelete.id))
        showToast(`${toDelete.name} deleted.`, 'success')
        setToDelete(null)
      }
    } catch {
      showToast('Could not delete the product. Please try again.', 'error')
    }
    setDeleting(false)
  }

  const controls = (product) => ({
    stock: <Stock product={product} onOpen={() => setStockId(product.id)} />,
    live: (
      <LiveSwitch
        product={product}
        busy={Boolean(savingId)}
        saving={savingId === product.id}
        onToggle={() => toggleLive(product)}
      />
    ),
    actions: (
      <Actions
        product={product}
        onStock={() => setStockId(product.id)}
        onDelete={() => setToDelete(product)}
      />
    ),
  })

  const stockProduct = products.find((p) => p.id === stockId)

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink">
              <Package className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {products.length} {products.length === 1 ? 'product' : 'products'}
              </p>
              <p className="text-sm text-white/70">
                {products.reduce((sum, p) => sum + stockOf(p).total, 0).toLocaleString('en-IN')}{' '}
                pieces in stock
              </p>
            </div>
          </div>
          <Link
            href="/admin/products/new"
            className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink transition-colors hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        </div>
      </section>

      {/* Counts that also filter the list */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Object.entries(STATUS).map(([key, { label, icon: Icon, match }]) => {
          const active = status === key
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(key)}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-left shadow-xs transition-colors sm:p-4 ${
                active
                  ? 'border-gold-bright bg-[#FFF3D1] ring-2 ring-gold-bright/30'
                  : 'border-cream-line bg-panel hover:border-ink'
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  active ? 'bg-gold text-ink' : 'bg-cream text-ink'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-xl font-extrabold text-ink">
                  {products.filter(match).length}
                </span>
                <span className="block text-xs font-bold text-muted">{label}</span>
              </span>
            </button>
          )
        })}
      </div>

      {/* Search, filters and layout */}
      <div className="flex flex-col gap-2 rounded-2xl border border-cream-line bg-panel p-3 xl:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category or badge"
            aria-label="Search products"
            className={`${SELECT} w-full !pl-10 !pr-10 !font-semibold`}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category"
            className={`${SELECT} sm:flex-1`}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            aria-label="Badge"
            className={`${SELECT} sm:flex-1`}
          >
            <option value="all">All badges</option>
            {badges.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
            <option value="none">No badge</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort"
            className={`${SELECT} sm:flex-1`}
          >
            {Object.entries(SORTS).map(([key, [label]]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex h-11 gap-1 rounded-xl border border-cream-line bg-white p-1">
            {[
              ['list', List, 'List view'],
              ['grid', LayoutGrid, 'Grid view'],
            ].map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => chooseView(key)}
                aria-label={label}
                aria-pressed={view === key}
                title={label}
                className={`flex flex-1 items-center justify-center rounded-lg px-3 ${
                  view === key ? 'bg-ink text-white' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-sm text-muted">
            Showing {shown.length} of {products.length}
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
          <Package className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-display text-lg font-extrabold text-ink">
            {products.length ? 'No product matches' : 'No products yet'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {products.length
              ? 'Change the search or clear the filters.'
              : 'Add your first product to start selling.'}
          </p>
        </div>
      ) : view === 'list' ? (
        <div>
          <div
            aria-hidden="true"
            className={`mb-2 hidden gap-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-muted xl:grid ${ROW_COLUMNS}`}
          >
            <span>Product</span>
            <span>Price</span>
            <span>Stock</span>
            <span>Website</span>
            <span>Actions</span>
          </div>
          <ul className="space-y-3">
            {shown.map((product) => {
              const { stock, live, actions } = controls(product)
              return (
                <li
                  key={product.id}
                  className={`flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-xs transition-shadow hover:shadow-card xl:grid xl:items-center ${ROW_COLUMNS}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      prefetch={false}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-cream-line bg-cream"
                    >
                      <SmartImage src={coverOf(product)} alt="" sizes="64px" />
                    </Link>
                    <div className="min-w-0">
                      <Tags product={product} />
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        prefetch={false}
                        className="mt-1 line-clamp-2 font-display text-sm font-extrabold text-ink hover:text-gold sm:text-base"
                      >
                        {product.name}
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 xl:contents">
                    <Price product={product} />
                    <div>{stock}</div>
                    <div>{live}</div>
                  </div>
                  {actions}
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-4">
          {shown.map((product) => {
            const { stock, live, actions } = controls(product)
            return (
              <li
                key={product.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-xs transition-shadow hover:shadow-card"
              >
                <div className="relative aspect-[4/5] bg-cream">
                  <SmartImage
                    src={coverOf(product)}
                    alt={product.name}
                    sizes="(max-width: 640px) 100vw, 340px"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <Tags product={product} />
                    <h2 className="mt-1 line-clamp-2 font-display text-base font-extrabold text-ink">
                      {product.name}
                    </h2>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <Price product={product} />
                    {live}
                  </div>
                  {stock}
                  {actions}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {stockProduct && (
        <StockEditor product={stockProduct} onClose={() => setStockId(null)} onSaved={stockSaved} />
      )}

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="delete-product-title"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              Delete “{toDelete.name}”?
            </h2>
            <p className="mt-2 text-sm text-muted">
              Its sizes, photos and details are removed too. This cannot be undone. To only take it
              off the website, switch it to Hidden instead.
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
