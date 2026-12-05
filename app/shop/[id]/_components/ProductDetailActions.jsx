'use client'

import React, { useCallback, useState } from 'react'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { useRouter } from 'next/navigation'
import {
  Award,
  Check,
  Heart,
  Minus,
  PackageSearch,
  Plus,
  Ruler,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import SizeChartPopup from './SizeChartPopup'
import SizeGuideModal from './SizeGuideModal'
import { formatPrice } from '@/lib/store'

const SIZE_GUIDE =
  'inline-flex items-center gap-2 text-sm font-extrabold text-gold underline decoration-gold-bright underline-offset-4 md:text-base'

export default function ProductDetailActions({
  product,
  selectedColor,
  onColorChange,
  shipping = {},
  wishlistRef,
  onWishlistChange,
}) {
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const router = useRouter()

  const [quantity, setQuantity] = useState(1)
  const [selectedSize, setSelectedSize] = useState('L')
  const [showSizeChart, setShowSizeChart] = useState(false)
  const closeSizeChart = useCallback(() => setShowSizeChart(false), [])
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isAddedSuccess, setIsAddedSuccess] = useState(false)

  // Extract clean bio text if short_description is stored as JSON or object
  const cleanShortDescription = (() => {
    const raw = product.short_description
    if (!raw) return null
    if (typeof raw === 'object') {
      return raw.bio || null
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim()
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed)
          return parsed.bio || null
        } catch {
          return null
        }
      }
      if (trimmed.startsWith('[')) return null
      return trimmed
    }
    return null
  })()

  // Initialize wishlist from localStorage
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('sinetero_wishlist')
      if (saved) {
        const parsed = JSON.parse(saved)
        setIsWishlisted(!!parsed[product.id])
      }
    } catch {}

    const handleWishlistChange = () => {
      try {
        const saved = localStorage.getItem('sinetero_wishlist')
        if (saved) {
          const parsed = JSON.parse(saved)
          setIsWishlisted(!!parsed[product.id])
        }
      } catch {}
    }

    window.addEventListener('sinetero-wishlist-change', handleWishlistChange)
    return () => window.removeEventListener('sinetero-wishlist-change', handleWishlistChange)
  }, [product.id])

  const handleToggleWishlist = () => {
    try {
      let currentMap = {}
      const saved = localStorage.getItem('sinetero_wishlist')
      if (saved) {
        try {
          currentMap = JSON.parse(saved)
        } catch {}
      }

      const next = !currentMap[product.id]
      currentMap[product.id] = next
      localStorage.setItem('sinetero_wishlist', JSON.stringify(currentMap))

      // Also cache product snapshot
      let cachedProducts = {}
      try {
        const raw = localStorage.getItem('sinetero_wishlist_products')
        if (raw) cachedProducts = JSON.parse(raw)
      } catch {}
      if (next) {
        cachedProducts[product.id] = {
          id: product.id,
          name: product.name,
          slug: product.slug || product.id,
          category_name: product.category_name,
          price: currentPrice,
          oldPrice: currentOldPrice,
          discount: currentOldPrice ? `${discountPercentage}% OFF` : null,
          image_url: product.image_url,
          badge: product.badge,
          sizes: availableSizes,
        }
      } else {
        delete cachedProducts[product.id]
      }
      localStorage.setItem('sinetero_wishlist_products', JSON.stringify(cachedProducts))

      setIsWishlisted(next)

      setTimeout(() => {
        window.dispatchEvent(new Event('sinetero-wishlist-change'))
      }, 0)

      if (next) {
        showToast('Saved to your wishlist!', 'success')
      } else {
        showToast('Removed from wishlist', 'info')
      }
    } catch (e) {
      console.error('Wishlist error in product details:', e)
    }
  }

  // Helper to extract clean size only (e.g. "Black - M" -> "M")
  const extractSizeOnly = (name) => {
    if (!name) return ''
    const trimmed = name.trim()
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

  const CANONICAL_SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', '4XL', '2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y']

  // Extract clean available sizes (only S, M, L, XL - no color names)
  const availableSizes = React.useMemo(() => {
    if (!product.variants || product.variants.length === 0) {
      return ['S', 'M', 'L', 'XL', 'XXL']
    }

    let relevantVariants = product.variants
    if (selectedColor) {
      const colorSpecific = product.variants.filter((v) =>
        v.variant_name.toLowerCase().includes(selectedColor.toLowerCase())
      )
      if (colorSpecific.length > 0) {
        relevantVariants = colorSpecific
      }
    }

    const rawCleanSizes = Array.from(
      new Set(relevantVariants.map((v) => extractSizeOnly(v.variant_name)).filter(Boolean))
    )

    if (rawCleanSizes.length === 0) {
      return ['S', 'M', 'L', 'XL', 'XXL']
    }

    return rawCleanSizes.sort((a, b) => {
      const idxA = CANONICAL_SIZE_ORDER.indexOf(a.toUpperCase())
      const idxB = CANONICAL_SIZE_ORDER.indexOf(b.toUpperCase())
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return a.localeCompare(b)
    })
  }, [product.variants, selectedColor])

  // Set default selected size if current isn't in availableSizes
  React.useEffect(() => {
    const isCurrentValid = availableSizes.some(
      (s) => s.toUpperCase() === selectedSize.toUpperCase()
    )
    if (!isCurrentValid && availableSizes.length > 0) {
      const hasL = availableSizes.find((s) => s.toUpperCase() === 'L')
      const hasM = availableSizes.find((s) => s.toUpperCase() === 'M')
      setSelectedSize(hasL || hasM || availableSizes[0])
    }
  }, [availableSizes, selectedSize])

  // Get active variant price based on pure size & selected color
  const activeVariant = React.useMemo(() => {
    if (!product.variants || product.variants.length === 0) return null
    return (
      product.variants.find((v) => {
        const pure = extractSizeOnly(v.variant_name).toLowerCase()
        const match = pure === selectedSize.toLowerCase()
        if (!selectedColor) return match
        return match && v.variant_name.toLowerCase().includes(selectedColor.toLowerCase())
      }) ||
      product.variants.find(
        (v) => extractSizeOnly(v.variant_name).toLowerCase() === selectedSize.toLowerCase()
      ) ||
      product.variants[0]
    )
  }, [product.variants, selectedSize, selectedColor])

  const currentPrice = activeVariant ? activeVariant.price : 0
  // A struck-through price only appears when an MRP is really saved for the product.
  const savedMrp = Number(activeVariant?.original_price || product.oldPrice) || 0
  const currentOldPrice = savedMrp > currentPrice ? savedMrp : null
  const discountPercentage = currentOldPrice
    ? Math.round(((currentOldPrice - currentPrice) / currentOldPrice) * 100)
    : 0

  const currentStock =
    activeVariant !== null && activeVariant !== undefined
      ? Number(activeVariant.stock_quantity ?? 0)
      : 10
  const isOutOfStock = activeVariant !== null && currentStock <= 0
  const isLowStock = !isOutOfStock && currentStock <= 5

  const handleAdd = (e) => {
    if (isOutOfStock) return
    addToCart(
      {
        id: product.id,
        name: `${product.name}${selectedColor ? ` (${selectedColor})` : ''}`,
        price: currentPrice,
        image_url: product.image_url,
        category_name: product.category_name,
        variant_id: activeVariant?.id || `${product.id}-${selectedSize.toLowerCase()}`,
        variant_name: `${selectedSize}${selectedColor ? ` / ${selectedColor}` : ''}`,
      },
      {
        event: e,
        sourceElement: e?.currentTarget,
      }
    )

    setIsAddedSuccess(true)
    setTimeout(() => {
      setIsAddedSuccess(false)
    }, 1800)
  }

  // Rating stats, updated when a new review is added
  const [liveReviewCount, setLiveReviewCount] = useState(Number(product.review_count) || 0)
  const [liveRating, setLiveRating] = useState(Number(product.rating) || 0)

  React.useEffect(() => {
    setLiveReviewCount(Number(product.review_count) || 0)
    setLiveRating(Number(product.rating) || 0)
  }, [product.review_count, product.rating])

  React.useEffect(() => {
    const handleNewReview = (e) => {
      const addedRating = Number(e?.detail?.rating) || 5
      setLiveReviewCount((prev) => {
        const nextCount = prev + 1
        setLiveRating((prevRating) => {
          if (prev === 0) return addedRating
          return Number(((prevRating * prev + addedRating) / nextCount).toFixed(1))
        })
        return nextCount
      })
    }
    window.addEventListener('sinetero-review-added', handleNewReview)
    return () => window.removeEventListener('sinetero-review-added', handleNewReview)
  }, [])

  const displayRating = liveReviewCount > 0 && liveRating > 0 ? liveRating : 0

  // The heart on the photo uses the same wishlist as the button here.
  React.useEffect(() => {
    if (wishlistRef) wishlistRef.current = handleToggleWishlist
  })
  React.useEffect(() => {
    onWishlistChange?.(isWishlisted)
  }, [isWishlisted, onWishlistChange])

  const handleBuyNow = () => {
    if (isOutOfStock) return
    handleAdd()
    router.push('/checkout')
  }

  const freeAbove = Number(shipping.free_threshold)
  const perks = [
    freeAbove > 0
      ? [Truck, 'Free Shipping', `On orders above ${formatPrice(freeAbove)}`]
      : [Truck, 'Delivery', 'Charges shown at checkout'],
    [PackageSearch, 'Order Tracking', 'Follow it in My Orders'],
    [Award, 'Premium Quality', 'Durable & comfortable'],
  ]
  const hasSizeChart = Boolean(product.sizeChart?.imageUrls?.length)

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl xl:text-5xl">
        {product.name}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('sinetero-open-reviews-tab'))}
          className="flex items-center gap-2 text-left transition-opacity hover:opacity-80"
          title="View customer reviews"
        >
          <span className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-5 w-5 ${
                  star <= Math.round(displayRating)
                    ? 'fill-gold-bright text-gold-bright'
                    : 'fill-gray-200 text-gray-200'
                }`}
              />
            ))}
          </span>
          {displayRating > 0 && (
            <span className="font-extrabold text-ink">{displayRating.toFixed(1)}</span>
          )}
          <span className="font-semibold text-muted">
            ({liveReviewCount} {liveReviewCount === 1 ? 'Review' : 'Reviews'})
          </span>
        </button>
        {product.sold_count && (
          <>
            <span className="text-border">|</span>
            <span className="text-sm font-semibold text-ink">{product.sold_count}</span>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 sm:gap-5">
        <span className="font-display text-4xl font-extrabold text-gold sm:text-5xl">
          {formatPrice(currentPrice)}
        </span>
        {currentOldPrice && (
          <>
            <span className="text-xl font-bold text-muted/70 line-through sm:text-2xl">
              {formatPrice(currentOldPrice)}
            </span>
            <span className="rounded-full bg-[#FFF0C7] px-4 py-2 text-sm font-extrabold text-gold">
              {discountPercentage}% OFF
            </span>
          </>
        )}

        <span
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold ${
            isOutOfStock
              ? 'bg-rose-100 text-rose-700'
              : isLowStock
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-current" />
          {isOutOfStock ? 'Out of Stock' : isLowStock ? `Only ${currentStock} left!` : 'In Stock'}
        </span>
      </div>

      {cleanShortDescription && (
        <p className="mt-4 leading-relaxed text-ink/80 md:text-lg">{cleanShortDescription}</p>
      )}

      <hr className="mt-5 border-border" />

      {product.colors?.length > 0 && (
        <div className="mt-5">
          <p className="text-ink/70 md:text-lg">
            Color:{' '}
            <strong className="text-ink">{selectedColor || product.colors[0]?.name}</strong>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {product.colors.map((c) => {
              const isSelected = selectedColor?.toLowerCase() === c.name.toLowerCase()
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => onColorChange(c.name)}
                  aria-label={`Select color ${c.name}`}
                  aria-pressed={isSelected}
                  title={c.name}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border-2 bg-white p-1 transition-transform hover:scale-105 ${
                    isSelected ? 'border-gold-bright' : 'border-border'
                  }`}
                >
                  <span
                    className="h-full w-full rounded-full border border-black/10"
                    style={{ backgroundColor: c.hex }}
                  />
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-ink/70 md:text-lg">
            Size: <strong className="uppercase text-ink">{selectedSize}</strong>
          </p>
          <button
            type="button"
            onClick={() => setShowSizeChart(true)}
            className={`${SIZE_GUIDE} cursor-pointer`}
          >
            <Ruler className="h-5 w-5" />
            Size Guide
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
          {availableSizes.map((size) => {
            const isSelected = selectedSize.toUpperCase() === size.toUpperCase()
            return (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                aria-pressed={isSelected}
                className={`flex h-12 min-w-[56px] items-center justify-center rounded-xl border px-4 font-extrabold transition-colors sm:h-14 sm:min-w-[76px] md:text-lg ${
                  isSelected
                    ? 'border-gold-bright bg-[#FFF0C7] text-gold'
                    : 'border-border bg-white text-ink shadow-soft hover:border-ink'
                }`}
              >
                {size}
              </button>
            )
          })}
        </div>
      </div>

      {/* Quantity and wishlist share a row on phones */}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] gap-3 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="flex h-14 items-center justify-between rounded-xl border border-border bg-white shadow-soft">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={isOutOfStock || quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-full items-center px-5 text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="text-center text-lg font-extrabold text-ink">
            {isOutOfStock ? 0 : quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            disabled={isOutOfStock || (currentStock > 0 && quantity >= currentStock)}
            aria-label="Increase quantity"
            className="flex h-full items-center px-5 text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={isWishlisted}
          className={`flex h-14 w-14 items-center justify-center rounded-xl border shadow-soft transition-colors sm:order-last ${
            isWishlisted
              ? 'border-gold-bright bg-[#FFF0C7] text-gold'
              : 'border-border bg-white text-ink hover:border-gold-bright'
          }`}
        >
          <Heart className={`h-6 w-6 ${isWishlisted ? 'fill-gold-bright' : ''}`} />
        </button>

        <div className="col-span-2 grid grid-cols-2 gap-3 sm:contents">
          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock}
            className={`flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-extrabold transition-colors md:text-lg ${
              isOutOfStock
                ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                : isAddedSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gold text-ink shadow-gold hover:bg-ink hover:text-white'
            }`}
          >
            {isOutOfStock ? (
              'Out of Stock'
            ) : isAddedSuccess ? (
              <>
                <Check className="h-5 w-5" strokeWidth={3} />
                Added!
              </>
            ) : (
              <>
                <ShoppingCart className="h-5 w-5 shrink-0" />
                Add to Cart
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className={`flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-extrabold transition-colors md:text-lg ${
              isOutOfStock
                ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400'
                : 'border-ink bg-white text-ink hover:bg-ink hover:text-white'
            }`}
          >
            <Zap className="h-5 w-5 shrink-0 fill-current" />
            Buy Now
          </button>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-[#FFF7E1] p-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-gold-bright/30 sm:px-2 sm:py-5">
        {perks.map(([Icon, title, text]) => (
          <li
            key={title}
            className="flex items-center gap-3 sm:flex-col sm:gap-2 sm:px-2 sm:text-center"
          >
            <Icon className="h-9 w-9 shrink-0 text-gold" strokeWidth={1.6} />
            <span className="min-w-0">
              <span className="block text-sm font-extrabold leading-tight text-ink md:text-base">
                {title}
              </span>
              <span className="mt-1 block text-xs leading-snug text-ink/70">{text}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* The product's own chart picture, otherwise the dashboard size table. */}
      {hasSizeChart ? (
        <SizeChartPopup
          isOpen={showSizeChart}
          onClose={closeSizeChart}
          imageUrls={product.sizeChart.imageUrls}
          title={product.sizeChart.title || 'SINETERO Size Chart'}
        />
      ) : (
        showSizeChart && <SizeGuideModal guide={product.sizeGuide} onClose={closeSizeChart} />
      )}
    </div>
  )
}
