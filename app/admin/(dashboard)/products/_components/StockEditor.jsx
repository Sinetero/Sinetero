'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Minus, Plus, Save, X } from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import { updateStock } from '@/actions/admin/productQuickEdit'
import { LOW_STOCK, SIZE_ORDER, variantSize } from '@/lib/productVariants'

const MAX_STOCK = 100000

// "Black - M" sorts by colour first, then from the smallest size up.
const colourOf = (name) => String(name || '').split(/\s+[-/•]\s+/)[0]
const bySize = (a, b) =>
  colourOf(a.variant_name).localeCompare(colourOf(b.variant_name)) ||
  SIZE_ORDER.indexOf(variantSize(a.variant_name)) -
    SIZE_ORDER.indexOf(variantSize(b.variant_name))

const isQuantity = (value) => /^\d{1,6}$/.test(value) && Number(value) <= MAX_STOCK

export default function StockEditor({ product, onClose, onSaved }) {
  const sizes = [...(product.product_variants || [])].sort(bySize)
  const [values, setValues] = useState(() =>
    Object.fromEntries(sizes.map((size) => [size.id, String(size.stock_quantity ?? 0)]))
  )
  const [forAll, setForAll] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const valid = sizes.every((size) => isQuantity(values[size.id]))
  const changes = sizes
    .filter((size) => Number(values[size.id]) !== Number(size.stock_quantity || 0))
    .map((size) => ({ id: size.id, quantity: Number(values[size.id]) }))

  const set = (id, value) => {
    setError('')
    setValues((current) => ({ ...current, [id]: value.replace(/\D/g, '').slice(0, 6) }))
  }
  const step = (id, by) =>
    set(id, String(Math.min(MAX_STOCK, Math.max(0, (Number(values[id]) || 0) + by))))

  const close = () => {
    if (!saving) onClose()
  }

  const save = async (event) => {
    event.preventDefault()
    if (!valid || !changes.length) return
    setSaving(true)
    try {
      const result = await updateStock(product.id, changes)
      if (result.success) {
        onSaved(product.id, changes)
        return
      }
      setError(result.error)
    } catch {
      setError('Could not save the stock. Please try again.')
    }
    setSaving(false)
  }

  return (
    <Overlay onClose={close}>
      <form
        onSubmit={save}
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-gold-bright">
              Update stock
            </p>
            <h2 id="stock-title" className="truncate font-display text-lg font-extrabold">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-gold hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sizes.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm text-muted">This product has no sizes yet.</p>
            <Link
              href={`/admin/products/${product.id}/edit`}
              className="mt-4 inline-flex h-11 items-center rounded-xl bg-gold px-6 text-sm font-extrabold text-ink hover:bg-ink hover:text-white"
            >
              Add Sizes
            </Link>
          </div>
        ) : (
          <>
            <div className="flex shrink-0 items-center gap-2 border-b border-cream-line p-4">
              <label htmlFor="stock-all" className="mr-auto text-sm font-extrabold text-ink">
                Same stock for every size
              </label>
              <input
                id="stock-all"
                value={forAll}
                onChange={(e) => setForAll(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                placeholder="10"
                className="h-10 w-20 rounded-xl border border-cream-line bg-white text-center text-sm font-bold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20"
              />
              <button
                type="button"
                onClick={() => sizes.forEach((size) => set(size.id, forAll))}
                disabled={!isQuantity(forAll) || saving}
                className="h-10 rounded-xl bg-ink px-4 text-xs font-bold text-white hover:bg-gold hover:text-ink disabled:opacity-40"
              >
                Apply
              </button>
            </div>

            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
              {sizes.map((size) => {
                const value = values[size.id]
                const quantity = Number(value) || 0
                return (
                  <li
                    key={size.id}
                    className="flex items-center gap-3 rounded-2xl border border-cream-line bg-cream p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-ink">
                        {size.variant_name}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          quantity === 0
                            ? 'text-red-600'
                            : quantity <= LOW_STOCK
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {quantity === 0
                          ? 'Sold out'
                          : quantity <= LOW_STOCK
                            ? 'Low stock'
                            : 'In stock'}
                        {size.is_active === false && ' (size turned off)'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => step(size.id, -1)}
                      disabled={saving || quantity === 0}
                      aria-label={`One less for ${size.variant_name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-ink hover:border-ink disabled:opacity-30"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      value={value}
                      onChange={(e) => set(size.id, e.target.value)}
                      inputMode="numeric"
                      aria-label={`Stock for ${size.variant_name}`}
                      disabled={saving}
                      className="h-10 w-20 rounded-xl border border-cream-line bg-white text-center text-sm font-extrabold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20"
                    />
                    <button
                      type="button"
                      onClick={() => step(size.id, 1)}
                      disabled={saving}
                      aria-label={`One more for ${size.variant_name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-ink hover:border-ink disabled:opacity-30"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="shrink-0 border-t border-cream-line p-4">
              {error && (
                <p role="alert" className="mb-3 text-sm font-semibold text-red-600">
                  {error}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <p className="mr-auto text-sm text-muted">
                  {!valid
                    ? 'Fill every box.'
                    : changes.length
                      ? `${changes.length} changed`
                      : 'No changes yet.'}
                </p>
                <button
                  type="button"
                  onClick={close}
                  disabled={saving}
                  className="h-11 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !valid || !changes.length}
                  className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Stock
                </button>
              </div>
            </div>
          </>
        )}
      </form>
    </Overlay>
  )
}
