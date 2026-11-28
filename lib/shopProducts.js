export function slugify(text) {
  if (!text) return ''
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const SHOP_CATEGORIES = [
  { id: 'all', name: 'All Products', icon: 'grid' },
  { id: 'hoodies', name: 'Hoodies', icon: 'hoodie' },
  { id: 'sweatshirts', name: 'Sweatshirts', icon: 'sweatshirt' },
  { id: 'jackets', name: 'Jackets', icon: 'jacket' },
  { id: 't-shirts', name: 'T-Shirts', icon: 'tshirt' },
  { id: 'caps', name: 'Caps', icon: 'accessories' },
  { id: 'accessories', name: 'Accessories', icon: 'accessories' },
  { id: 'new-arrivals', name: 'New Arrivals', icon: 'sparkles', badge: 'NEW' },
  { id: 'bestseller', name: 'Best Sellers', icon: 'flame', badge: 'HOT' },
]

export function productMatchesCategory(p, categoryId, categorySlug) {
  if (!p) return false
  if (!categoryId || categoryId === 'all') return true

  const id = String(categoryId).toLowerCase().trim()
  const slug = String(categorySlug || '')
    .toLowerCase()
    .trim()
  const pCat = String(p.category_id || '')
    .toLowerCase()
    .trim()

  // 1. Direct match on ID or slug first
  if (pCat && (pCat === id || (slug && pCat === slug) || p.category_id === categoryId)) {
    return true
  }

  // 2. Curated badge / collection categories
  // New Arrivals Drop (Curated category or badge)
  if (id === 'new-arrivals' || id === 'new' || id === 'new-drops' || slug === 'new-arrivals') {
    const badgeNorm = (p.badge || '').trim().toLowerCase()
    return (
      badgeNorm.includes('new') ||
      p.curated_category === 'new-arrivals' ||
      (Array.isArray(p.tags) && p.tags.includes('new-arrivals')) ||
      pCat === 'new-drops' ||
      pCat === 'new-arrivals' ||
      false
    )
  }

  // Hot Bestseller (HOT - Most popular streetwear fits)
  if (
    id === 'bestseller' ||
    id === 'best-sellers' ||
    id === 'hot-bestseller' ||
    slug === 'bestseller'
  ) {
    const badgeNorm = (p.badge || '').trim().toLowerCase()
    return (
      badgeNorm.includes('hot') ||
      badgeNorm.includes('best') ||
      p.curated_category === 'bestseller' ||
      (Array.isArray(p.tags) && p.tags.includes('bestseller')) ||
      pCat === 'best-sellers' ||
      pCat === 'bestseller' ||
      false
    )
  }

  // Trending (TRENDING - Viral fits setting the wave)
  if (id === 'trending' || slug === 'trending') {
    const badgeNorm = (p.badge || '').trim().toLowerCase()
    return (
      badgeNorm.includes('trend') ||
      badgeNorm.includes('fire') ||
      p.curated_category === 'trending' ||
      (Array.isArray(p.tags) && p.tags.includes('trending')) ||
      pCat === 'trending' ||
      false
    )
  }

  // Exclusive (EXCLUSIVE - Numbered runs, 1-of-1 drops)
  if (id === 'exclusive' || id === 'limited-edition' || slug === 'exclusive') {
    const badgeNorm = (p.badge || '').trim().toLowerCase()
    return (
      badgeNorm.includes('exclus') ||
      badgeNorm.includes('limit') ||
      p.curated_category === 'exclusive' ||
      (Array.isArray(p.tags) && p.tags.includes('exclusive')) ||
      pCat === 'exclusive' ||
      pCat === 'limited-edition' ||
      false
    )
  }

  // 3. Men Streetwear
  if (id === 'men' || slug === 'men') {
    const gender = String(p.gender || '').toLowerCase()
    return (
      pCat === 'men' || (gender.length > 0 && (gender.includes('men') || gender.includes('unisex')))
    )
  }

  // 4. Women Streetwear
  if (id === 'women' || slug === 'women') {
    const gender = String(p.gender || '').toLowerCase()
    return (
      pCat === 'women' ||
      (gender.length > 0 && (gender.includes('women') || gender.includes('unisex')))
    )
  }

  // 5. Apparel categories (flexible fallback matching)
  if (id === 'hoodies' || slug === 'hoodies' || id.includes('hoodie')) {
    return pCat === 'hoodies' || pCat.includes('hoodie')
  }
  if (
    id === 't-shirts' ||
    slug === 't-shirts' ||
    id === 'tshirts' ||
    id.includes('oversize') ||
    id === 'acid-wash'
  ) {
    return (
      pCat === 't-shirts' ||
      pCat === 'tshirts' ||
      pCat.includes('oversize') ||
      pCat.includes('t-shirt')
    )
  }
  if (id === 'jackets' || slug === 'jackets' || id.includes('jacket')) {
    return pCat === 'jackets' || pCat.includes('jacket')
  }
  if (id === 'sweatshirts' || slug === 'sweatshirts' || id.includes('sweatshirt')) {
    return pCat === 'sweatshirts' || pCat.includes('sweatshirt')
  }
  if (
    id === 'bottoms' ||
    slug === 'bottoms' ||
    id.includes('bottom') ||
    id.includes('cargo') ||
    id.includes('jogger')
  ) {
    return (
      pCat === 'bottoms' ||
      pCat.includes('bottom') ||
      pCat.includes('cargo') ||
      pCat.includes('jogger')
    )
  }
  if (id === 'accessories' || slug === 'accessories' || id.includes('accessori')) {
    return pCat === 'accessories' || pCat.includes('accessori')
  }

  return p.category_id === categoryId || pCat === id || (slug !== '' && pCat === slug)
}

// Products are loaded dynamically from Supabase database
export const SHOP_PRODUCTS = []

export function getProductByIdOrSlug(idOrSlug) {
  return SHOP_PRODUCTS.find((p) => p.id === idOrSlug || p.slug === idOrSlug)
}
