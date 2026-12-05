'use client'

import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { SHOP_CATEGORIES, productMatchesCategory } from '@/lib/shopProducts'
import {
  ADULT_SIZES,
  KIDS_SIZES,
  SECTIONS,
  inSection,
  readSection,
  sectionName,
} from '@/lib/audience'
import ShopSidebarFilter from './ShopSidebarFilter'
import ShopProductCard from './ShopProductCard'
import ShopToolbar from './ShopToolbar'
import ShopMobileDrawer from './ShopMobileDrawer'
import CategoryThumb from './CategoryThumb'
import PageLoader from '@/components/PageLoader'
import { SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react'
import { useToast } from '@/context/ToastContext'

const PRODUCTS_PER_PAGE = 12

export default function ShopGrid({
  initialProducts = [],
  categories = [],
  selectedCategory: initialCategoryParam = '',
  allProductsImage = '',
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { showToast } = useToast()

  // Combine initial DB products with our rich catalogue of homepage & mockup streetwear products
  const allCatalogueProducts = useMemo(() => {
    const existingIds = new Set()
    const list = []

    // 1. First add real DB products (so newly created / edited products appear first and override any mockup)
    if (Array.isArray(initialProducts) && initialProducts.length > 0) {
      initialProducts.forEach((p) => {
        if (!existingIds.has(p.id) && p.is_active !== false) {
          existingIds.add(p.id)
          list.push({
            id: p.id,
            slug: p.slug || p.id,
            name: p.name,
            category_id: p.category_id || 't-shirts',
            audience: p.audience,
            category_name:
              p.category_name ||
              categories.find((c) => c.id === p.category_id)?.name ||
              'Collection',
            price: Number(p.price) || 0,
            oldPrice: Number(p.oldPrice) > Number(p.price) ? Number(p.oldPrice) : null,
            discount:
              Number(p.oldPrice) > Number(p.price)
                ? `${Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)}% OFF`
                : null,
            image_url: p.image_url || '/images/fallback.svg',
            badge: p.badge || undefined,
            rating: Number(p.rating) || 0,
            review_count: Number(p.review_count) || 0,
            variants: p.variants || [],
            sizes: (p.variants || []).filter((v) => v.stock > 0).map((v) => v.name),
            in_stock: (p.variants || []).some((v) => v.stock > 0),
            is_active: true,
            colors: p.colors || [{ name: 'Black', hex: '#0B1727' }],
            description: p.description,
          })
        }
      })
    }

    return list
  }, [initialProducts, categories])

  // The price slider and colour swatches only offer what the catalogue really has.
  const priceLimit = useMemo(() => {
    const highest = Math.max(0, ...allCatalogueProducts.map((p) => p.price))
    return Math.max(500, Math.ceil(highest / 500) * 500)
  }, [allCatalogueProducts])

  const availableColours = useMemo(() => {
    const byName = new Map()
    allCatalogueProducts.forEach((p) =>
      p.colors?.forEach((c) => {
        if (!byName.has(c.name.toLowerCase())) byName.set(c.name.toLowerCase(), c)
      })
    )
    return Array.from(byName.values())
  }, [allCatalogueProducts])

  // Active categories for the sidebar filter (synced with active products: curated badges only show when a product actually has them!)
  const filterCategories = useMemo(() => {
    const allOption = {
      id: 'all',
      name: 'All Products',
      icon: 'grid',
      image_url: allProductsImage,
    }

    const activeDbCategories = (categories || []).filter((c) => c.is_active !== false)
    const activeDbMap = new Map(activeDbCategories.map((c) => [c.id.toLowerCase(), c]))

    const categoryMeta = {
      'new-arrivals': { icon: 'sparkles', badge: 'NEW', description: 'Fresh drops dropped weekly' },
      bestseller: { icon: 'flame', badge: 'HOT', description: 'Most popular streetwear fits' },
      trending: { icon: 'trending', badge: 'TRENDING', description: 'Viral fits setting the wave' },
      exclusive: { icon: 'tag', badge: 'EXCLUSIVE', description: 'Limited edition 1-of-1 drops' },
      hoodies: { icon: 'hoodie' },
      't-shirts': { icon: 'tshirt' },
      sweatshirts: { icon: 'sweatshirt' },
      jackets: { icon: 'jacket' },
      bottoms: { icon: 'bottoms' },
      accessories: { icon: 'accessories' },
    }

    const filteredList = [allOption]

    // Curated badge categories: ONLY include in the filter IF at least 1 active product has this badge or collection!
    const curatedKeys = [
      { id: 'new-arrivals', name: 'New Arrivals', icon: 'sparkles', badge: 'NEW' },
      { id: 'bestseller', name: 'Hot Bestseller', icon: 'flame', badge: 'HOT' },
      { id: 'trending', name: 'Trending', icon: 'trending', badge: 'TRENDING' },
      { id: 'exclusive', name: 'Exclusive', icon: 'tag', badge: 'EXCLUSIVE' },
    ]

    curatedKeys.forEach((curated) => {
      // Check if any product actually has this badge or category assigned!
      const hasProduct = allCatalogueProducts.some((p) => productMatchesCategory(p, curated.id))

      if (hasProduct) {
        const dbCat = activeDbMap.get(curated.id)
        filteredList.push({
          id: curated.id,
          name: dbCat?.name || curated.name,
          icon: curated.icon,
          badge: curated.badge,
          image_url: dbCat?.image_url,
          description: dbCat?.description || categoryMeta[curated.id]?.description,
        })
      }
    })

    // Apparel categories
    const standardApparelOrder = [
      'hoodies',
      't-shirts',
      'sweatshirts',
      'jackets',
      'caps',
      'bottoms',
      'accessories',
    ]

    const processedIds = new Set(['new-arrivals', 'bestseller', 'trending', 'exclusive'])

    standardApparelOrder.forEach((id) => {
      const dbCat = activeDbMap.get(id)
      const hasProduct = allCatalogueProducts.some((p) => productMatchesCategory(p, id))
      if ((dbCat && dbCat.is_active !== false) || (!categories.length && hasProduct)) {
        processedIds.add(id)
        const meta = categoryMeta[id] || { icon: 'grid' }
        filteredList.push({
          id: dbCat?.id || id,
          name:
            dbCat?.name ||
            (id === 't-shirts' ? 'T-Shirts' : id.charAt(0).toUpperCase() + id.slice(1)),
          icon: meta.icon,
          badge: meta.badge,
          image_url: dbCat?.image_url,
          description: dbCat?.description || meta.description,
        })
      }
    })

    // Any custom categories created in admin
    activeDbCategories.forEach((dbCat) => {
      const id = dbCat.id.toLowerCase()
      if (!processedIds.has(id)) {
        processedIds.add(id)
        const meta = categoryMeta[id] || { icon: 'grid' }
        filteredList.push({
          id: dbCat.id,
          name: dbCat.name,
          icon: meta.icon,
          badge: meta.badge,
          image_url: dbCat.image_url,
          description: dbCat.description,
        })
      }
    })

    return filteredList
  }, [allCatalogueProducts, categories, allProductsImage])

  // Read URL params
  const categoryQuery = searchParams.get('category') || initialCategoryParam || 'all'
  const filterQuery = searchParams.get('filter') || ''
  const genderQuery = searchParams.get('gender') || ''
  const featuredQuery = searchParams.get('featured') === 'true'
  const searchQuery = searchParams.get('search') || ''

  // Men, Women or Kids. Older links such as ?category=women still work.
  const section = readSection(searchParams.get('for') || genderQuery || categoryQuery)

  const sectionProducts = useMemo(
    () => allCatalogueProducts.filter((p) => inSection(p.audience, section)),
    [allCatalogueProducts, section]
  )

  const availableSizes = useMemo(() => {
    if (section === 'kids') return KIDS_SIZES
    const hasKids = sectionProducts.some((p) => p.audience === 'kids')
    return hasKids ? [...ADULT_SIZES, ...KIDS_SIZES] : ADULT_SIZES
  }, [section, sectionProducts])

  // Normalize any query parameter into a single category identifier
  const getInitialCategory = () => {
    if (
      featuredQuery ||
      filterQuery === 'new' ||
      filterQuery === 'new-arrivals' ||
      categoryQuery === 'new-arrivals' ||
      categoryQuery === 'new-drops'
    ) {
      return 'new-arrivals'
    }
    if (
      filterQuery === 'bestseller' ||
      filterQuery === 'best-sellers' ||
      categoryQuery === 'bestseller' ||
      categoryQuery === 'best-sellers'
    ) {
      return 'bestseller'
    }
    if (filterQuery === 'trending' || categoryQuery === 'trending') {
      return 'trending'
    }
    if (
      filterQuery === 'exclusive' ||
      categoryQuery === 'exclusive' ||
      categoryQuery === 'limited-edition'
    ) {
      return 'exclusive'
    }
    if (categoryQuery && categoryQuery !== 'all') {
      if (categoryQuery.includes('oversize') || categoryQuery === 'acid-wash') {
        return 't-shirts'
      }
      if (categoryQuery === 'streetwear-collection') {
        return 'hoodies'
      }
      const match = categories.find((c) => c.id === categoryQuery || c.slug === categoryQuery)
      if (match) return match.id
      if (SHOP_CATEGORIES.some((c) => c.id === categoryQuery)) {
        return categoryQuery
      }
    }
    return 'all'
  }

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState(getInitialCategory)
  const [priceMax, setPriceMax] = useState(priceLimit)
  const [selectedSizes, setSelectedSizes] = useState([])
  const [selectedColors, setSelectedColors] = useState([])
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState('grid4')
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false)
  const [wishlist, setWishlist] = useState({})

  // Filter loading state for right-side product area
  const [isFilterLoading, setIsFilterLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const filterTimeoutRef = useRef(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    setCurrentPage(1)
    setIsFilterLoading(true)
    if (filterTimeoutRef.current) clearTimeout(filterTimeoutRef.current)
    filterTimeoutRef.current = setTimeout(() => {
      setIsFilterLoading(false)
    }, 450)

    return () => {
      if (filterTimeoutRef.current) clearTimeout(filterTimeoutRef.current)
    }
  }, [
    section,
    selectedCategory,
    priceMax,
    selectedSizes,
    selectedColors,
    inStockOnly,
    sortBy,
    searchQuery,
  ])

  // Adult and kids sizes differ, so a chosen size does not carry over.
  useEffect(() => {
    setSelectedSizes([])
  }, [section])

  // Sync category state when URL changes
  useEffect(() => {
    const effective = getInitialCategory()
    setSelectedCategory(effective)
  }, [categoryQuery, filterQuery, genderQuery, featuredQuery])

  const handleSelectCategory = (catId) => {
    setSelectedCategory(catId)
    router.push(shopLink(section, catId), { scroll: false })
  }

  const shopLink = (nextSection, catId) => {
    const query = new URLSearchParams()
    if (nextSection) query.set('for', nextSection)
    if (catId !== 'all') query.set('category', catId)
    return query.size ? `/shop?${query}` : '/shop'
  }

  // Wishlist local persistence
  useEffect(() => {
    const loadWishlist = () => {
      try {
        const saved = localStorage.getItem('sinetero_wishlist')
        if (saved) setWishlist(JSON.parse(saved))
      } catch (e) {}
    }

    loadWishlist()
    window.addEventListener('sinetero-wishlist-change', loadWishlist)
    window.addEventListener('storage', loadWishlist)
    return () => {
      window.removeEventListener('sinetero-wishlist-change', loadWishlist)
      window.removeEventListener('storage', loadWishlist)
    }
  }, [])

  const toggleWishlist = (id) => {
    try {
      let currentMap = {}
      const saved = localStorage.getItem('sinetero_wishlist')
      if (saved) {
        try {
          currentMap = JSON.parse(saved)
        } catch {}
      }

      const nextVal = !currentMap[id]
      currentMap[id] = nextVal
      localStorage.setItem('sinetero_wishlist', JSON.stringify(currentMap))

      const found = allCatalogueProducts.find((p) => p.id === id)
      if (found) {
        let cachedProducts = {}
        try {
          const raw = localStorage.getItem('sinetero_wishlist_products')
          if (raw) cachedProducts = JSON.parse(raw)
        } catch {}
        if (nextVal) {
          cachedProducts[id] = found
        } else {
          delete cachedProducts[id]
        }
        localStorage.setItem('sinetero_wishlist_products', JSON.stringify(cachedProducts))
      }

      setWishlist({ ...currentMap })

      setTimeout(() => {
        window.dispatchEvent(new Event('sinetero-wishlist-change'))
      }, 0)

      if (nextVal) {
        showToast('Saved to wishlist!', 'success')
      } else {
        showToast('Removed from wishlist', 'info')
      }
    } catch (e) {
      console.error('Wishlist error in ShopGrid:', e)
    }
  }

  // Toggle Size
  const handleToggleSize = (size) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    )
  }

  // Toggle Color
  const handleToggleColor = (colorName) => {
    setSelectedColors((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName]
    )
  }

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedCategory('all')
    setPriceMax(priceLimit)
    setSelectedSizes([])
    setSelectedColors([])
    setInStockOnly(false)
    setSortBy('newest')
    setCurrentPage(1)
    router.push('/shop', { scroll: false })
  }

  // Count active filters
  const hasActiveFilters =
    selectedCategory !== 'all' ||
    priceMax < priceLimit ||
    selectedSizes.length > 0 ||
    selectedColors.length > 0 ||
    inStockOnly

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (priceMax < priceLimit ? 1 : 0) +
    selectedSizes.length +
    selectedColors.length +
    (inStockOnly ? 1 : 0)

  // Category counts calculation using productMatchesCategory
  const categoryCounts = useMemo(() => {
    const counts = { all: sectionProducts.length }
    filterCategories.forEach((cat) => {
      if (cat.id !== 'all') {
        counts[cat.id] = sectionProducts.filter((p) =>
          productMatchesCategory(p, cat.id)
        ).length
      }
    })
    return counts
  }, [sectionProducts, filterCategories])

  // In stock count
  const inStockCount = useMemo(() => {
    return sectionProducts.filter((p) => p.in_stock).length
  }, [sectionProducts])

  // Main Filtered and Sorted Products
  const filteredProducts = useMemo(() => {
    return sectionProducts
      .filter((p) => {
        // Search query
        if (searchQuery) {
          const q = searchQuery.toLowerCase()
          const matchName = p.name.toLowerCase().includes(q)
          const matchCategory = p.category_name.toLowerCase().includes(q)
          if (!matchName && !matchCategory) return false
        }

        // Category filter (Handles New Arrivals, Hot Bestseller, Trending, Exclusive, Hoodies, etc.)
        if (selectedCategory !== 'all') {
          if (!productMatchesCategory(p, selectedCategory)) {
            return false
          }
        }

        // Price filter
        if (p.price > priceMax) {
          return false
        }

        // Size filter
        if (selectedSizes.length > 0) {
          const hasSize = p.sizes.some((s) => selectedSizes.includes(s))
          if (!hasSize) return false
        }

        // Color filter
        if (selectedColors.length > 0) {
          const hasColor = p.colors?.some((c) =>
            selectedColors.some((sel) => sel.toLowerCase() === c.name.toLowerCase())
          )
          if (!hasColor) return false
        }

        // In Stock filter
        if (inStockOnly && !p.in_stock) {
          return false
        }

        return true
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'price-asc':
            return a.price - b.price
          case 'price-desc':
            return b.price - a.price
          case 'rating':
            return b.rating - a.rating
          case 'discount': {
            const discA = a.oldPrice ? (a.oldPrice - a.price) / a.oldPrice : 0
            const discB = b.oldPrice ? (b.oldPrice - b.price) / b.oldPrice : 0
            return discB - discA
          }
          case 'newest':
          default:
            return 0 // maintain curated order
        }
      })
  }, [
    sectionProducts,
    searchQuery,
    selectedCategory,
    priceMax,
    selectedSizes,
    selectedColors,
    inStockOnly,
    sortBy,
  ])

  const currentCategory =
    filterCategories.find((c) => c.id === selectedCategory) ||
    SHOP_CATEGORIES.find((c) => c.id === selectedCategory)
  const categoryTitle = currentCategory?.name || 'All Products'
  let currentCategoryName = categoryTitle
  if (section) {
    const kind = selectedCategory === 'all' ? 'Collection' : categoryTitle
    currentCategoryName = `${sectionName(section)} ${kind}`
  }

  // ── Pagination Computations ──
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE
    return filteredProducts.slice(startIndex, startIndex + PRODUCTS_PER_PAGE)
  }, [filteredProducts, currentPage])

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return
    setCurrentPage(page)

    if (typeof window !== 'undefined') {
      const topEl = document.getElementById('shop-products-top')
      if (topEl) {
        topEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 380, behavior: 'smooth' })
      }
    }
  }

  const getPageNumbers = () => {
    const pages = []
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages)
      } else if (currentPage === 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages)
      } else if (currentPage >= totalPages - 3) {
        pages.push(
          1,
          '...',
          totalPages - 4,
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages
        )
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages)
      }
    }
    return pages
  }

  return (
    <div className="w-full">
      {/* ── Toolbar Bar (Breadcrumbs, Counts, Sort, View Modes) ── */}
      <ShopToolbar
        currentCategoryName={currentCategoryName}
        filteredProductsCount={filteredProducts.length}
        rangeStart={(currentPage - 1) * PRODUCTS_PER_PAGE + 1}
        rangeEnd={Math.min(currentPage * PRODUCTS_PER_PAGE, filteredProducts.length)}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenMobileFilter={() => setIsMobileDrawerOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Shop sections */}
      <div role="group" aria-label="Shop for" className="mb-4 flex flex-wrap gap-2">
        {['', ...SECTIONS].map((key) => (
          <button
            key={key || 'all'}
            type="button"
            onClick={() => router.push(shopLink(key, selectedCategory), { scroll: false })}
            aria-pressed={section === key}
            className={`h-10 rounded-full border px-5 text-sm font-bold transition-colors ${
              section === key
                ? 'border-ink bg-ink text-white'
                : 'border-border bg-white text-ink hover:border-ink'
            }`}
          >
            {key ? sectionName(key) : 'All'}
          </button>
        ))}
      </div>

      {/* Quick category chips for phones and tablets */}
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:-mx-10 md:px-10 lg:hidden">
        {filterCategories
          .filter((cat) => cat.id === 'all' || categoryCounts[cat.id] > 0)
          .map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-xs font-bold transition-colors ${
                selectedCategory === cat.id
                  ? 'border-ink bg-ink text-white'
                  : 'border-border bg-white text-ink'
              }`}
            >
              <CategoryThumb src={cat.image_url} className="h-8 w-8 rounded-full" />
              {cat.name}
            </button>
          ))}
      </div>

      {/* ── Main Layout: Sidebar (Desktop) + Products Area ── */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:gap-8">
        {/* Left Sticky Sidebar (Desktop Only) */}
        <aside className="no-scrollbar sticky top-[calc(92px+var(--announcement-h,0px))] hidden max-h-[calc(100vh-112px-var(--announcement-h,0px))] overflow-y-auto rounded-2xl lg:block">
          <ShopSidebarFilter
            categories={filterCategories}
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            categoryCounts={categoryCounts}
            priceRange={[0, priceMax]}
            onPriceChange={(newMax) => setPriceMax(newMax)}
            minPriceLimit={0}
            maxPriceLimit={priceLimit}
            availableSizes={availableSizes}
            selectedSizes={selectedSizes}
            onToggleSize={handleToggleSize}
            availableColors={availableColours}
            selectedColors={selectedColors}
            onToggleColor={handleToggleColor}
            inStockOnly={inStockOnly}
            onToggleInStock={setInStockOnly}
            inStockCount={inStockCount}
            onResetFilters={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </aside>

        {/* Right Main Grid Area */}
        <div id="shop-products-top" className="w-full min-w-0 scroll-mt-28">
          {/* Active Filter Tags Row (if any) */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="text-xs font-semibold text-stone-500">Filters applied:</span>

              {selectedCategory !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF0C7] text-[#9A6400]">
                  Category: {currentCategoryName}
                  <button
                    onClick={() => handleSelectCategory('all')}
                    className="hover:text-black ml-0.5"
                  >
                    ×
                  </button>
                </span>
              )}

              {priceMax < priceLimit && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF0C7] text-[#9A6400]">
                  Max: ₹{priceMax.toLocaleString('en-IN')}
                  <button onClick={() => setPriceMax(priceLimit)} className="hover:text-black ml-0.5">
                    ×
                  </button>
                </span>
              )}

              {selectedSizes.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-200 text-stone-800"
                >
                  Size: {s}
                  <button onClick={() => handleToggleSize(s)} className="hover:text-black ml-0.5">
                    ×
                  </button>
                </span>
              ))}

              {selectedColors.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-200 text-stone-800"
                >
                  Color: {c}
                  <button onClick={() => handleToggleColor(c)} className="hover:text-black ml-0.5">
                    ×
                  </button>
                </span>
              ))}

              <button
                onClick={handleResetFilters}
                className="text-xs font-bold text-[#9A6400] hover:underline ml-2"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Main Products Grid Area with Filter Loader */}
          {isFilterLoading ? (
            <div className="w-full min-h-[380px] sm:min-h-[480px] bg-white/70 backdrop-blur-[4px] rounded-2xl border border-stone-200/80 flex items-center justify-center p-6 sm:p-12 transition-all animate-fade-in shadow-xs">
              <PageLoader fullScreen={false} text="Loading..." />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="w-full bg-white rounded-3xl border border-stone-200/90 p-8 sm:p-14 text-center shadow-sm">
              <div className="w-16 h-16 rounded-full bg-[#FFF0C7] text-[#9A6400] flex items-center justify-center mx-auto mb-4">
                <SlidersHorizontal className="w-8 h-8" />
              </div>
              <h3 className="font-display font-bold text-2xl uppercase tracking-wide text-[#0B1727]">
                No Streetwear Found
              </h3>
              <p className="text-stone-500 text-sm max-w-md mx-auto mt-2 leading-relaxed">
                We couldn&apos;t find any pieces matching your current filters. Try broadening your
                search or clearing applied filters.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-6 px-6 py-3 rounded-full bg-[#0B1727] hover:bg-[#FDB714] text-white hover:text-ink text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md active:scale-95"
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === 'list' ? (
            /* ── List Layout ── */
            <div className="flex flex-col gap-4 animate-fade-in">
              {paginatedProducts.map((product) => (
                <ShopProductCard
                  key={product.id}
                  product={product}
                  viewMode="list"
                  isWishlisted={!!wishlist[product.id]}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          ) : (
            /* ── Grid Layout (Wider cards: 2 Cols Mobile, 2/3 Cols Tablet, 3 Cols Desktop) ── */
            <div className="grid grid-cols-2 gap-3 animate-fade-in sm:gap-4 md:grid-cols-3 xl:gap-6">
              {paginatedProducts.map((product) => (
                <ShopProductCard
                  key={product.id}
                  product={product}
                  viewMode="grid4"
                  isWishlisted={!!wishlist[product.id]}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          )}

          {/* ── Modern Transparent Streetwear Pagination (No Container Background) ── */}
          {!isFilterLoading && totalPages > 1 && (
            <div className="mt-8 sm:mt-12 pt-6 border-t border-stone-200/80 flex items-center justify-center select-none bg-transparent">
              <nav
                aria-label="Shop Catalog Pagination"
                className="flex items-center justify-center gap-1.5 sm:gap-2.5 bg-transparent"
              >
                {/* Prev Arrow (Modern Minimal Bordered Button) */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-stone-200 bg-white text-[#0B1727] hover:border-[#0B1727] hover:bg-[#0B1727] hover:text-white active:scale-90 transition-all duration-200 flex items-center justify-center shadow-2xs disabled:opacity-20 disabled:hover:border-stone-200 disabled:hover:bg-white disabled:hover:text-[#0B1727] disabled:cursor-not-allowed cursor-pointer shrink-0"
                  aria-label="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]" />
                </button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1 sm:gap-1.5 font-body">
                  {getPageNumbers().map((p, idx) => {
                    if (p === '...') {
                      return (
                        <span
                          key={`ellipsis-${idx}`}
                          className="w-6 h-8 sm:h-9 flex items-center justify-center text-xs sm:text-sm font-semibold text-stone-400 select-none tracking-widest"
                        >
                          ...
                        </span>
                      )
                    }
                    const pageNum = Number(p)
                    const isActive = pageNum === currentPage
                    return (
                      <button
                        key={`page-${pageNum}`}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs sm:text-sm transition-all duration-200 cursor-pointer ${
                          isActive
                            ? 'bg-[#0B1727] text-white font-bold shadow-md scale-105'
                            : 'bg-transparent text-stone-700 font-semibold hover:text-[#0B1727] hover:bg-stone-100 active:scale-95'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={`Go to page ${pageNum}`}
                      >
                        {pageNum}
                      </button>
                    )
                  })}
                </div>

                {/* Next Arrow (Modern Minimal Bordered Button) */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-stone-200 bg-white text-[#0B1727] hover:border-[#0B1727] hover:bg-[#0B1727] hover:text-white active:scale-90 transition-all duration-200 flex items-center justify-center shadow-2xs disabled:opacity-20 disabled:hover:border-stone-200 disabled:hover:bg-white disabled:hover:text-[#0B1727] disabled:cursor-not-allowed cursor-pointer shrink-0"
                  aria-label="Next Page"
                >
                  <ChevronRight className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]" />
                </button>
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* ── Mobile Filter Slide-out Drawer ── */}
      <ShopMobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        filteredCount={filteredProducts.length}
        totalCount={sectionProducts.length}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
      >
        <ShopSidebarFilter
          categories={filterCategories}
          selectedCategory={selectedCategory}
          onSelectCategory={(catId) => {
            handleSelectCategory(catId)
            setIsMobileDrawerOpen(false)
          }}
          categoryCounts={categoryCounts}
          priceRange={[0, priceMax]}
          onPriceChange={(newMax) => setPriceMax(newMax)}
          minPriceLimit={0}
          maxPriceLimit={priceLimit}
          availableSizes={availableSizes}
          selectedSizes={selectedSizes}
          onToggleSize={handleToggleSize}
          availableColors={availableColours}
          selectedColors={selectedColors}
          onToggleColor={handleToggleColor}
          inStockOnly={inStockOnly}
          onToggleInStock={setInStockOnly}
          inStockCount={inStockCount}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </ShopMobileDrawer>
    </div>
  )
}
