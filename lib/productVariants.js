export const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', 'XXXL', '4XL', '2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y']

// A size with this many pieces or fewer counts as low stock in the dashboard.
export const LOW_STOCK = 5

// Variant names are stored as "Black - M", "M / Black" or just "M"; this returns "M".
export function variantSize(variantName) {
  const parts = String(variantName || '')
    .trim()
    .split(/\s+[-/•]\s+/)
  const size = parts.find((part) => SIZE_ORDER.includes(part.toUpperCase()))
  return size ? size.toUpperCase() : parts.at(-1) || 'Default'
}

// The stored colour field is either a JSON list or comma separated names.
export function parseProductColors(field) {
  if (!field) return []
  try {
    if (field.startsWith('[')) {
      return JSON.parse(field)
        .map((c) => ({ name: c.name.trim(), hex: c.hex || '#0B1727' }))
        .filter((c) => c.name)
    }
  } catch {
    // not valid JSON: read it as plain names
  }
  return field
    .split(',')
    .map((name) => ({ name: name.trim(), hex: '#0B1727' }))
    .filter((c) => c.name)
}

// The sizes a product card offers, smallest first.
export function sizeVariants(variants) {
  return (variants || [])
    .filter((v) => v.is_active !== false)
    .map((v) => ({
      id: v.id,
      name: variantSize(v.variant_name),
      label: v.variant_name || '',
      price: Number(v.price) || 0,
      stock: Number(v.stock_quantity) || 0,
    }))
    .sort((a, b) => SIZE_ORDER.indexOf(a.name) - SIZE_ORDER.indexOf(b.name))
}

function toNumber(value) {
  if (typeof value !== 'number') return null
  if (!Number.isFinite(value)) return null

  return value
}

export function selectDisplayVariant(variants) {
  const activeVariants = (variants || []).filter(
    (variant) => variant.is_active !== false && toNumber(variant.price) !== null
  )

  if (activeVariants.length === 0) return null

  const inStockVariants = activeVariants.filter((variant) => (variant.stock_quantity || 0) > 0)
  const candidates = inStockVariants.length > 0 ? inStockVariants : activeVariants
  const [selectedVariant] = [...candidates].sort((a, b) => {
    const priceDifference = (toNumber(a.price) || 0) - (toNumber(b.price) || 0)
    if (priceDifference !== 0) return priceDifference

    return (b.stock_quantity || 0) - (a.stock_quantity || 0)
  })

  return {
    id: selectedVariant.id || null,
    price: toNumber(selectedVariant.price),
    original_price: toNumber(selectedVariant.original_price),
  }
}
