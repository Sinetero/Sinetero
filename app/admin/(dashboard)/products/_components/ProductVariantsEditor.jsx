'use client'

import { useState, useTransition, useEffect } from 'react'
import { Plus, Trash2, Edit2, Check, Loader2, Zap } from 'lucide-react'
import {
  updateProductVariant,
  deleteProductVariant,
  bulkCreateProductVariants,
  bulkUpdateVariantsStock,
} from '@/actions/products'
import { sizesFor } from '@/lib/audience'

function normalizeName(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

function variantBelongsToColor(variantName, colorName) {
  const normalizedVariantName = normalizeName(variantName)
  const normalizedColorName = normalizeName(colorName)

  return (
    normalizedVariantName === normalizedColorName ||
    normalizedVariantName.startsWith(`${normalizedColorName} -`) ||
    normalizedVariantName.startsWith(`${normalizedColorName} /`) ||
    normalizedVariantName.startsWith(`${normalizedColorName} `)
  )
}

export function extractSizeOnly(value) {
  if (!value) return ''
  const trimmed = value.trim()
  if (trimmed.includes(' - ')) {
    const parts = trimmed.split(' - ')
    return parts[parts.length - 1].trim()
  }
  if (trimmed.includes(' / ')) {
    const parts = trimmed.split(' / ')
    return parts[parts.length - 1].trim()
  }
  if (trimmed.includes('(')) {
    return trimmed.replace(/\(.*?\)/g, '').trim()
  }
  return trimmed
}

export function extractColorFromVariant(value) {
  if (!value) return null
  const trimmed = value.trim()
  if (trimmed.includes(' - ')) {
    const parts = trimmed.split(' - ')
    return parts.slice(0, -1).join(' - ').trim()
  }
  if (trimmed.includes(' / ')) {
    const parts = trimmed.split(' / ')
    return parts.slice(0, -1).join(' / ').trim()
  }
  const match = trimmed.match(/\((.*?)\)/)
  if (match) return match[1].trim()
  return null
}

// A cell in the quick add rows.
const CELL =
  'block w-full min-w-0 rounded-lg border border-cream-line bg-white px-2 py-2 text-sm text-ink focus:border-gold-bright focus:outline-none'

export function ProductVariantsEditor({ productId, variants, colorName, audience }) {
  // Adults also get XS in the quick add form; kids sizes go by age.
  const standardSizes = audience === 'kids' ? sizesFor(audience) : ['XS', ...sizesFor(audience)]
  const [isPending, startTransition] = useTransition()
  const [editingId, setEditingId] = useState(null)
  const [isAdding, setIsAdding] = useState(false)
  const [activeTab, setActiveTab] = useState('All')
  const [variantsList, setVariantsList] = useState(variants)
  const [shortcutStock, setShortcutStock] = useState('10')
  const [isUpdatingStock, setIsUpdatingStock] = useState(false)
  const [stockSuccessMsg, setStockSuccessMsg] = useState('')

  // Sync state if server prop updates
  useEffect(() => {
    setVariantsList(variants)
  }, [variants])

  // Real-time listener for color stock changes dispatched from ProductForm
  useEffect(() => {
    const handleColorStockUpdated = (e) => {
      const detail = e.detail
      if (!detail || typeof detail.stock !== 'number') return
      const { colorName: targetColor, stock } = detail

      setVariantsList((prev) =>
        prev.map((v) => {
          const belongs = variantBelongsToColor(v.variant_name, targetColor)
          const isGeneric = !extractColorFromVariant(v.variant_name)
          if (belongs || (isGeneric && (!targetColor || targetColor.toLowerCase() === 'all'))) {
            return { ...v, stock_quantity: stock }
          }
          return v
        })
      )
    }

    window.addEventListener('sinetero-color-stock-updated', handleColorStockUpdated)
    return () => window.removeEventListener('sinetero-color-stock-updated', handleColorStockUpdated)
  }, [])

  // Derive colors
  const productColors = (() => {
    if (!colorName) return []
    try {
      if (colorName.startsWith('[')) {
        const parsed = JSON.parse(colorName)
        return parsed.map((c) => c.name.trim()).filter(Boolean)
      }
    } catch (e) {}
    return colorName
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
  })()

  // A renamed or removed colour must not leave the list filtered by it
  useEffect(() => {
    setActiveTab('All')
  }, [colorName])

  // Filter variants for display based on active color tab
  const displayedVariants = variantsList.filter((v) => {
    if (activeTab === 'All') return true

    return variantBelongsToColor(v.variant_name, activeTab)
  })

  // Single Edit Form State
  const [formData, setFormData] = useState({
    variant_name: '',
    price: '',
    original_price: '',
    stock_quantity: '0',
    is_active: true,
  })

  // Bulk Add Form State
  const [bulkData, setBulkData] = useState([])
  // Colours the rows in the add form are saved for
  const [chosenColors, setChosenColors] = useState([])

  // Sets one stock number on the sizes already saved
  const handleApplyShortcutStock = async (stockStr) => {
    const val = Math.max(0, parseInt(stockStr || '0', 10) || 0)
    setShortcutStock(val.toString())
    setIsUpdatingStock(true)
    setVariantsList((prev) =>
      prev.map((v) =>
        activeTab === 'All' || variantBelongsToColor(v.variant_name, activeTab)
          ? { ...v, stock_quantity: val }
          : v
      )
    )

    try {
      const result = await bulkUpdateVariantsStock(
        productId,
        val,
        activeTab === 'All' ? null : activeTab
      )
      if (result.error) {
        alert(`Error updating stock: ${result.error}`)
      } else {
        setStockSuccessMsg(
          `All ${activeTab === 'All' ? 'sizes' : `${activeTab} sizes`} updated to ${val} stock in database!`
        )
        setTimeout(() => setStockSuccessMsg(''), 3000)
      }
    } catch (err) {
      alert(`Failed to update stock: ${err.message}`)
    } finally {
      setIsUpdatingStock(false)
    }
  }

  const newRow = (size, from) => ({
    id: crypto.randomUUID(),
    variant_name: size,
    price: from ? String(from.price) : '',
    original_price: from?.original_price ? String(from.original_price) : '',
    stock_quantity: from ? String(from.stock_quantity) : '10',
    is_active: from ? from.is_active : true,
  })

  const initializeBulkForm = () => {
    // Filled in from a size saved without a colour. Colour sizes are not copied,
    // so one colour's price or stock is never written over another's by accident.
    const plain = (size) =>
      variantsList.find(
        (v) =>
          !extractColorFromVariant(v.variant_name) &&
          v.variant_name.toLowerCase() === size.toLowerCase()
      )
    setBulkData(standardSizes.map((size) => newRow(size, plain(size))))
    setChosenColors(productColors)
    setIsAdding(true)
    setEditingId(null)
    setActiveTab('All')
  }

  const addCustomSizeRow = () => {
    setBulkData((prev) => [...prev, newRow('')])
  }

  const toggleColor = (color) => {
    setChosenColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    )
  }

  const removeBulkRow = (id) => {
    setBulkData((prev) => prev.filter((r) => r.id !== id))
  }

  const updateBulkRow = (id, field, value) => {
    setBulkData((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  const resetForm = () => {
    setFormData({
      variant_name: '',
      price: '',
      original_price: '',
      stock_quantity: '0',
      is_active: true,
    })
    setBulkData([])
    setIsAdding(false)
    setEditingId(null)
  }

  const handleEdit = (variant) => {
    setFormData({
      variant_name: extractSizeOnly(variant.variant_name),
      price: variant.price.toString(),
      original_price: variant.original_price ? variant.original_price.toString() : '',
      stock_quantity: variant.stock_quantity.toString(),
      is_active: variant.is_active,
    })
    setEditingId(variant.id)
    setIsAdding(false)
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this size option?')) {
      startTransition(async () => {
        setVariantsList((prev) => prev.filter((v) => v.id !== id))
        const result = await deleteProductVariant(id, productId)

        if (result.error) {
          alert(result.error)
        }
      })
    }
  }

  const handleSingleSubmit = (e) => {
    e.preventDefault()
    startTransition(async () => {
      const fd = new FormData()
      fd.append('product_id', productId)

      let finalName = formData.variant_name.trim()
      if (editingId) {
        const original = variantsList.find((v) => v.id === editingId)
        const col = original ? extractColorFromVariant(original.variant_name) : null
        if (col && !finalName.toLowerCase().includes(col.toLowerCase())) {
          finalName = `${col} - ${finalName}`
        }
      } else if (activeTab !== 'All' && activeTab !== 'General') {
        finalName = `${activeTab} - ${finalName}`
      }

      fd.append('variant_name', finalName)
      fd.append('price', formData.price)
      if (formData.original_price) fd.append('original_price', formData.original_price)
      fd.append('stock_quantity', formData.stock_quantity)
      if (formData.is_active) fd.append('is_active', 'on')

      if (editingId) {
        fd.append('id', editingId)
        const result = await updateProductVariant({}, fd)

        if (result.error) {
          alert(result.error)
          return
        }

        // Optimistically update variantsList in UI
        setVariantsList((prev) =>
          prev.map((v) =>
            v.id === editingId
              ? {
                  ...v,
                  variant_name: finalName,
                  price: parseFloat(formData.price),
                  original_price: formData.original_price
                    ? parseFloat(formData.original_price)
                    : null,
                  stock_quantity: parseInt(formData.stock_quantity || '0', 10),
                  is_active: formData.is_active,
                }
              : v
          )
        )
      }
      resetForm()
    })
  }

  // Only rows with a size and a price are saved
  const filledRows = bulkData.filter(
    (r) => r.variant_name.trim() !== '' && String(r.price).trim() !== ''
  )
  const targetColors = productColors.filter((color) => chosenColors.includes(color))
  const saveCount = filledRows.length * (productColors.length ? targetColors.length : 1)
  const hasPlainSizes =
    productColors.length > 0 && variantsList.some((v) => !extractColorFromVariant(v.variant_name))

  const handleBulkSubmit = (e) => {
    e.preventDefault()

    if (filledRows.length === 0) {
      alert('Please enter a price for at least one size.')
      return
    }
    if (productColors.length > 0 && targetColors.length === 0) {
      alert('Please tick at least one colour.')
      return
    }

    // Saved as "Colour - Size", one for every ticked colour
    const colors = productColors.length > 0 ? targetColors : [null]
    const formattedVariants = colors.flatMap((color) =>
      filledRows.map((r) => ({
        variant_name: color ? `${color} - ${r.variant_name.trim()}` : r.variant_name.trim(),
        price: parseFloat(r.price),
        original_price: r.original_price ? parseFloat(r.original_price) : null,
        stock_quantity: parseInt(r.stock_quantity || '0', 10),
        is_active: r.is_active,
      }))
    )

    startTransition(async () => {
      const result = await bulkCreateProductVariants(productId, formattedVariants)

      if (result.error) {
        alert(result.error)
        return
      }

      resetForm()
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-ink">Size Options</h3>
        {!isAdding && !editingId && (
          <button
            type="button"
            onClick={initializeBulkForm}
            disabled={isPending || isUpdatingStock}
            className="admin-primary-action px-4 py-2 text-sm rounded-md"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Size Options
          </button>
        )}
      </div>

      {/* Stock shortcut, for sizes already saved */}
      {!isAdding && variantsList.length > 0 && (
        <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-r from-[#FAF9F8] via-white to-amber-50/20 border border-stone-200/90 shadow-2xs space-y-2">
          <div className="flex flex-col flex-wrap justify-between gap-4">
            <div className="flex items-center gap-2 w-full">
              <div className="w-7 h-7 rounded-lg bg-[#FDB714]/10 text-[#9A6400] flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-stone-900">Stock Shortcut (Bulk Set)</span>
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                    Instant
                  </span>
                </div>
              </div>
            </div>

            {/* Quick presets + input + Apply button */}
            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap justify-between">
              <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-lg px-2 py-1 shadow-2xs">
                <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                  Stock:
                </span>
                <input
                  type="number"
                  min="0"
                  value={shortcutStock}
                  onChange={(e) => setShortcutStock(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleApplyShortcutStock(shortcutStock)
                    }
                  }}
                  className="w-12 text-xs font-black text-center text-stone-900 bg-transparent focus:outline-none"
                  placeholder="10"
                />
              </div>

              {/* Presets */}
              <div className="flex items-center gap-1">
                {['5', '10', '20', '50'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleApplyShortcutStock(preset)}
                    disabled={isPending || isUpdatingStock}
                    className="text-[11px] font-bold px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                    title={`Apply ${preset} stock to all sizes`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleApplyShortcutStock(shortcutStock)}
                disabled={isPending || isUpdatingStock}
                className="px-3 py-1.5 bg-[#0B1727] hover:bg-black text-white text-xs font-bold rounded-lg transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {isUpdatingStock ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span>Apply to All</span>
              </button>
            </div>
          </div>

          {stockSuccessMsg && (
            <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-md flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>{stockSuccessMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Color Filter Tabs: they filter the saved list */}
      {!isAdding && productColors.length > 0 && variantsList.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-cream-line pb-3">
          {['All', ...productColors].map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setActiveTab(color)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === color ? 'bg-ink text-white' : 'text-ink/60 hover:bg-panel2'
              }`}
            >
              {color === 'All'
                ? `All Sizes (${variantsList.length})`
                : `${color} (${variantsList.filter((v) => variantBelongsToColor(v.variant_name, color)).length})`}
            </button>
          ))}
        </div>
      )}

      {/* SINGLE EDIT FORM */}
      {editingId && (
        <form
          onSubmit={handleSingleSubmit}
          className="bg-cream-deep p-4 sm:p-5 rounded-xl border border-cream-line shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-cream-line">
            <h4 className="text-sm font-bold text-ink">Edit Size Option</h4>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-ink/60 hover:text-ink font-semibold"
            >
              Cancel
            </button>
          </div>
          <div className="space-y-4">
            {/* Responsive Grid: 2 cols on mobile, 4 cols on desktop */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="min-w-0">
                <label className="block text-[11px] font-bold text-ink/70 uppercase tracking-wider mb-1 truncate">
                  Size Name
                </label>
                <input
                  required
                  type="text"
                  maxLength={100}
                  value={formData.variant_name}
                  onChange={(e) => setFormData({ ...formData, variant_name: e.target.value })}
                  className="block w-full rounded-md border-cream-line shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs sm:text-sm px-2.5 py-1.5 sm:py-2 border bg-panel font-bold text-ink"
                  placeholder={audience === 'kids' ? 'e.g. 4-5Y' : 'e.g. M, L, XL'}
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[11px] font-bold text-ink/70 uppercase tracking-wider mb-1 truncate">
                  Price (₹)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="block w-full rounded-md border-cream-line shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs sm:text-sm px-2.5 py-1.5 sm:py-2 border bg-panel"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[11px] font-bold text-ink/70 uppercase tracking-wider mb-1 truncate">
                  Old Price (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.original_price}
                  onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
                  className="block w-full rounded-md border-cream-line shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs sm:text-sm px-2.5 py-1.5 sm:py-2 border bg-panel"
                  placeholder="Optional"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[11px] font-bold text-ink/70 uppercase tracking-wider mb-1 truncate">
                  Stock
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.stock_quantity}
                  onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                  className="block w-full rounded-md border-cream-line shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs sm:text-sm px-2.5 py-1.5 sm:py-2 border bg-panel font-bold text-ink"
                />
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="flex items-center justify-between pt-2 border-t border-cream-line">
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-cream-line text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <span className="ml-2 text-xs sm:text-sm font-medium text-ink/80">Active</span>
              </label>
              <div className="flex gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isPending}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-ink/80 bg-panel border border-cream-line rounded-md shadow-sm hover:bg-panel2 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="admin-primary-action px-3.5 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-md cursor-pointer inline-flex items-center"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* BULK ADD FORM */}
      {isAdding && (
        <form
          onSubmit={handleBulkSubmit}
          className="rounded-xl border border-cream-line bg-cream-deep p-3 shadow-sm sm:p-4"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-cream-line pb-3">
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-bold text-ink/80">Quick Add Size Options</h4>
              <p className="text-xs text-ink/60 mt-1">
                Fill in the prices, then press Save.
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomSizeRow}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-cream-line bg-white px-3 py-2 text-xs font-bold text-ink transition-colors hover:border-gold-bright"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Add Custom Size
            </button>
          </div>

          {productColors.length > 0 && (
            <div className="mb-4 rounded-xl border border-cream-line bg-white p-3">
              <p className="text-xs font-bold text-ink">1. Which colours?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {productColors.map((color) => (
                  <label
                    key={color}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-cream-line px-3 py-2 text-xs font-bold text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={chosenColors.includes(color)}
                      onChange={() => toggleColor(color)}
                      className="h-4 w-4 cursor-pointer"
                    />
                    {color}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-ink/60">
                The sizes below are saved for every ticked colour. If one colour has a different
                price, tick only that colour and save it separately.
              </p>
              {hasPlainSizes && (
                <p className="mt-2 text-[11px] font-semibold text-red-600">
                  Sizes without a colour are already saved. After saving colour sizes, delete those
                  from the list below.
                </p>
              )}
            </div>
          )}

          <p className="mb-2 text-xs font-bold text-ink">
            {productColors.length > 0 ? '2. ' : ''}Price and stock for each size. A size with no
            price is not saved.
          </p>

          <div className="space-y-2">
            <div className="variant-grid px-2 text-[10px] font-bold uppercase tracking-wide text-ink/60">
              <span>Size</span>
              <span>Price (₹)*</span>
              <span>Old price</span>
              <span>Stock*</span>
              <span className="text-center">Active</span>
              <span />
            </div>

            {bulkData.map((row) => (
              <div
                key={row.id}
                className="variant-grid rounded-xl border border-cream-line bg-white p-2"
              >
                <input
                  type="text"
                  aria-label="Size name"
                  value={row.variant_name}
                  onChange={(e) => updateBulkRow(row.id, 'variant_name', e.target.value)}
                  className={`${CELL} font-bold`}
                  placeholder={audience === 'kids' ? '4-5Y' : 'M'}
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  aria-label="Price"
                  value={row.price}
                  onChange={(e) => updateBulkRow(row.id, 'price', e.target.value)}
                  className={CELL}
                  placeholder="0.00"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  aria-label="Old price (optional)"
                  value={row.original_price}
                  onChange={(e) => updateBulkRow(row.id, 'original_price', e.target.value)}
                  className={CELL}
                  placeholder="Optional"
                />
                <input
                  type="number"
                  min="0"
                  aria-label="Stock"
                  value={row.stock_quantity}
                  onChange={(e) => updateBulkRow(row.id, 'stock_quantity', e.target.value)}
                  className={CELL}
                />
                <input
                  type="checkbox"
                  aria-label="Active"
                  checked={row.is_active}
                  onChange={(e) => updateBulkRow(row.id, 'is_active', e.target.checked)}
                  className="h-4 w-4 cursor-pointer justify-self-center rounded border-cream-line"
                />
                <button
                  type="button"
                  onClick={() => removeBulkRow(row.id)}
                  className="justify-self-center rounded-md p-1.5 text-ink/40 transition-colors hover:bg-red-50 hover:text-red-500"
                  title="Remove Size"
                  aria-label="Remove size"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 mt-6 pt-4 border-t border-cream-line">
            <p className="mr-auto text-xs font-semibold text-ink/60">
              {saveCount} {saveCount === 1 ? 'size option' : 'size options'} will be saved
            </p>
            <button
              type="button"
              onClick={resetForm}
              disabled={isPending}
              className="px-4 py-2 text-sm font-medium text-ink/80 bg-panel border border-cream-line rounded-md shadow-sm hover:bg-panel2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || bulkData.length === 0}
              className="admin-primary-action px-6 py-2 text-sm rounded-md"
            >
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Sizes
            </button>
          </div>
        </form>
      )}

      {variantsList.length > 0 ? (
        <div className="space-y-4">
          {/* Mobile Cards View (sm:hidden) */}
          <div className="sm:hidden space-y-2.5">
            {displayedVariants.map((variant) => (
              <div
                key={variant.id}
                className={`p-3.5 rounded-xl border bg-panel transition-all ${
                  editingId === variant.id
                    ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500'
                    : 'border-cream-line shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center min-w-[32px] h-7 px-2.5 rounded-[5px] bg-[#0B1727] text-white font-extrabold text-xs tracking-wider shadow-2xs">
                      {extractSizeOnly(variant.variant_name)}
                    </span>
                    {extractColorFromVariant(variant.variant_name) && (
                      <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                        {extractColorFromVariant(variant.variant_name)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEdit(variant)}
                      disabled={isPending}
                      className="text-indigo-600 bg-indigo-50 p-1.5 rounded-lg hover:bg-indigo-100 transition-colors cursor-pointer"
                      title="Edit Size"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(variant.id)}
                      disabled={isPending}
                      className="text-red-600 bg-red-50 p-1.5 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                      title="Delete Size"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-cream-line/70 text-xs">
                  <div>
                    <span className="text-[10px] text-ink/50 uppercase tracking-wider block font-bold">
                      Price
                    </span>
                    <span className="font-bold text-ink">₹{variant.price}</span>
                    {variant.original_price && (
                      <span className="text-[10px] text-ink/40 line-through ml-1">
                        ₹{variant.original_price}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] text-ink/50 uppercase tracking-wider block font-bold">
                      Stock
                    </span>
                    <span className="font-extrabold text-ink">{variant.stock_quantity}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-ink/50 uppercase tracking-wider block font-bold">
                      Status
                    </span>
                    {variant.is_active ? (
                      <span className="text-[11px] font-bold text-emerald-600">Active</span>
                    ) : (
                      <span className="text-[11px] font-bold text-stone-400">Inactive</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto bg-panel shadow-2xs ring-1 ring-stone-200/90 rounded-xl">
            <table className="min-w-full divide-y divide-cream-line">
              <thead className="bg-cream-deep">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-ink">
                    Size
                  </th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-ink">Price</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-ink">Stock</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-ink">Status</th>
                  <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-line bg-panel">
                {displayedVariants.map((variant) => (
                  <tr
                    key={variant.id}
                    className={
                      editingId === variant.id
                        ? 'bg-indigo-50'
                        : 'hover:bg-panel2 transition-colors'
                    }
                  >
                    <td className="whitespace-nowrap py-3.5 pl-4 pr-3 text-sm font-bold text-ink">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center min-w-[32px] h-7 px-2.5 rounded-[5px] bg-[#0B1727] text-white font-extrabold text-xs tracking-wider shadow-2xs">
                          {extractSizeOnly(variant.variant_name)}
                        </span>
                        {extractColorFromVariant(variant.variant_name) && (
                          <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                            {extractColorFromVariant(variant.variant_name)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-ink/60">
                      <div className="flex flex-col">
                        <span className="font-medium text-ink">₹{variant.price}</span>
                        {variant.original_price && (
                          <span className="text-xs text-ink/40 line-through">
                            ₹{variant.original_price}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm font-bold text-ink">
                      {variant.stock_quantity}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-ink/60">
                      {variant.is_active ? (
                        <span className="inline-flex items-center rounded-md bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 ring-1 ring-inset ring-green-600/20">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-cream-deep px-2.5 py-1 text-xs font-medium text-ink/60 ring-1 ring-inset ring-ink/10">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(variant)}
                          disabled={isPending}
                          className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-1.5 rounded hover:bg-indigo-100 transition-colors cursor-pointer"
                          title="Edit Size"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(variant.id)}
                          disabled={isPending}
                          className="text-red-600 hover:text-red-900 bg-red-50 p-1.5 rounded hover:bg-red-100 transition-colors cursor-pointer"
                          title="Delete Size"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-cream-deep border-2 border-dashed border-cream-line rounded-xl">
          <p className="text-sm font-semibold text-ink/60">No size options added yet.</p>
          <p className="text-sm text-ink/60 mt-2">Add sizes like "S", "M", "L" to this product.</p>
        </div>
      )}
    </div>
  )
}
