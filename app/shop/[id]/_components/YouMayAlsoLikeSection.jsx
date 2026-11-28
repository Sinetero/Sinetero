'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import RelatedProductCard from './RelatedProductCard'
import { parseProductColors, sizeVariants } from '@/lib/productVariants'

import { useToast } from '@/context/ToastContext'

const ARROW =
  'absolute top-[36%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink shadow-card transition-opacity disabled:pointer-events-none disabled:opacity-30 sm:h-12 sm:w-12'

export default function YouMayAlsoLikeSection({
  products = [],
  currentProductId,
  categoryId,
  categoryName,
}) {
  const { showToast } = useToast()
  const [wishlist, setWishlist] = useState({})
  const trackRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(0)

  // Listen to wishlist updates globally
  useEffect(() => {
    const loadWishlist = () => {
      try {
        const saved = localStorage.getItem('sinetero_wishlist')
        if (saved) setWishlist(JSON.parse(saved))
      } catch {}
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

      const found = displayItems.find((p) => p.id === id)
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
      console.error('Wishlist error in YouMayAlsoLike:', e)
    }
  }

  // Resolve category-based similar products (DB first, then shop catalog matching same category)
  const displayItems = useMemo(() => {
    const existingIds = new Set()
    if (currentProductId) existingIds.add(currentProductId)

    const list = []

    // Helper to format a raw product to ShopProduct
    const formatProduct = (p) => {
      const price = Number(p.price) || 0
      const oldPrice = Number(p.oldPrice) > price ? Number(p.oldPrice) : null
      const discount =
        p.discount ||
        (oldPrice > price ? `${Math.round(((oldPrice - price) / oldPrice) * 100)}% OFF` : null)

      const variants = sizeVariants(p.product_variants)

      return {
        id: p.id,
        slug: p.slug || p.id,
        name: p.name,
        category_id: p.category_id || categoryId || 't-shirts',
        category_name: p.category_name || categoryName || 'Streetwear',
        price,
        oldPrice,
        discount,
        image_url: p.image_url || p.featured_image_url || '/images/fallback.svg',
        badge: p.badge || undefined,
        rating: Number(p.rating) || 0,
        review_count: Number(p.review_count) || 0,
        sizes: [...new Set(variants.map((v) => v.name))],
        variants,
        in_stock: variants.length === 0 || variants.some((v) => v.stock > 0),
        is_active: true,
        colors: p.colors || parseProductColors(p.color_name),
        color_name: p.color_name,
        product_images: p.product_images,
        gallery_images: p.gallery_images,
        product_variants: p.product_variants,
        description: p.description,
      }
    }

    // 1. Direct products from DB passed as props that match the current category
    if (Array.isArray(products) && products.length > 0) {
      products.forEach((p) => {
        if (!existingIds.has(p.id) && p.is_active !== false) {
          const matchesCat =
            !categoryId ||
            p.category_id === categoryId ||
            (categoryName && p.category_name?.toLowerCase() === categoryName.toLowerCase())

          if (matchesCat) {
            existingIds.add(p.id)
            list.push(formatProduct(p))
          }
        }
      })
    }

    // 2. If still less than 12, include remaining passed products
    if (list.length < 12 && Array.isArray(products)) {
      products.forEach((p) => {
        if (!existingIds.has(p.id) && p.is_active !== false) {
          existingIds.add(p.id)
          list.push(formatProduct(p))
        }
      })
    }

    return list.slice(0, 12)
  }, [products, currentProductId, categoryId, categoryName])

  // A "page" is one screenful of cards; the dots follow it.
  const checkScroll = () => {
    const el = trackRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const rest = scrollWidth - clientWidth
    const count = rest > 6 ? Math.ceil((scrollWidth - 6) / clientWidth) : 1
    setCanScrollLeft(scrollLeft > 6)
    setCanScrollRight(scrollLeft < rest - 6)
    setPages(count)
    setPage(count > 1 ? Math.round((scrollLeft / rest) * (count - 1)) : 0)
  }

  useEffect(() => {
    checkScroll()
    const handleResize = () => checkScroll()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [displayItems.length])

  const scrollBy = (dir) => {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' })
  }

  const goToPage = (index) => {
    const el = trackRef.current
    if (!el || pages < 2) return
    el.scrollTo({
      left: ((el.scrollWidth - el.clientWidth) * index) / (pages - 1),
      behavior: 'smooth',
    })
  }

  if (displayItems.length === 0) return null

  return (
    <section className="relative isolate mt-12 border-t border-border pt-10 md:mt-16">
      {/* Soft yellow sweeps, reaching into the page gutters */}
      <div className="pointer-events-none absolute inset-y-0 -left-4 -right-4 -z-10 md:-left-10 md:-right-10 lg:-left-16 lg:-right-16 xl:-left-28 xl:-right-28">
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 500"
          preserveAspectRatio="none"
          className="h-full w-full text-gold-bright"
        >
          <path d="M0 150C40 110 80 70 150 20C90 90 40 150 0 215Z" fill="currentColor" opacity="0.14" />
          <path d="M1000 300C940 390 850 460 720 500C870 480 950 430 1000 380Z" fill="currentColor" opacity="0.22" />
        </svg>
      </div>

      <div className="relative mb-7 grid grid-cols-2 items-center gap-4 md:mb-9 lg:grid-cols-[1fr_auto_1fr]">
        <div className="order-first col-span-2 text-center lg:order-none lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <p className="flex items-center justify-center gap-4 text-[11px] font-extrabold uppercase tracking-[0.35em] text-gold sm:text-sm">
            <span className="h-0.5 w-10 bg-gold-bright sm:w-16" />
            Discover More
            <span className="h-0.5 w-10 bg-gold-bright sm:w-16" />
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
            You May Also Like
          </h2>
          <p className="mt-3 text-sm text-ink/70 sm:text-lg">
            More styles you&apos;ll love from our collection.
          </p>
        </div>

        <Link
          prefetch={false}
          href="/shop"
          className="col-span-2 inline-flex justify-self-center rounded-2xl border border-gold-bright bg-[#FFF7E1] px-6 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-gold sm:py-3.5 sm:text-sm lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:justify-self-end"
        >
          View All
        </Link>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          disabled={!canScrollLeft}
          aria-label="Previous products"
          className={`${ARROW} -left-2 bg-white lg:-left-6`}
        >
          <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

        <div
          ref={trackRef}
          onScroll={checkScroll}
          className="no-scrollbar flex w-full snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-0.5 py-2 sm:gap-4 lg:gap-5"
        >
          {displayItems.map((p) => (
            <div
              key={p.id}
              className="flex w-[calc((100%-12px)/2)] shrink-0 snap-start sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-60px)/4)] xl:w-[calc((100%-80px)/5)]"
            >
              <RelatedProductCard
                product={p}
                isWishlisted={!!wishlist[p.id]}
                onToggleWishlist={toggleWishlist}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(1)}
          disabled={!canScrollRight}
          aria-label="Next products"
          className={`${ARROW} -right-2 bg-gold lg:-right-6`}
        >
          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>
      </div>

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToPage(index)}
              aria-label={`Show products page ${index + 1}`}
              aria-current={page === index ? 'true' : undefined}
              className={`h-3.5 w-3.5 rounded-full transition-colors ${
                page === index ? 'bg-gold-bright' : 'bg-ink/15 hover:bg-ink/30'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
