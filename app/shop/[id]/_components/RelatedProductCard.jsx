'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Check, Heart, ShoppingBag, Star, X } from 'lucide-react'
import { SizeButtons } from '@/app/shop/_components/ShopProductCard'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { slugify } from '@/lib/shopProducts'
import { formatPrice } from '@/lib/store'

// How long the "added" tick stays before the colours come back.
const ADDED_MS = 1600

// The card of the "You May Also Like" row.
export default function RelatedProductCard({ product, isWishlisted = false, onToggleWishlist }) {
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const [colourIndex, setColourIndex] = useState(0)
  const [picking, setPicking] = useState(false)
  const [added, setAdded] = useState(null)
  const [imgSrc, setImgSrc] = useState(product.image_url)

  const href = `/shop/${product.slug || slugify(product.name) || product.id}`
  const colours = product.colors || []
  const colour = colours[colourIndex]?.name
  const allVariants = product.variants || []
  // With several colours, only offer the sizes of the chosen one.
  const ofColour = colour
    ? allVariants.filter((v) => v.label?.toLowerCase().includes(colour.toLowerCase()))
    : []
  const variants = ofColour.length ? ofColour : allVariants
  const soldOut = variants.length > 0 && variants.every((v) => v.stock <= 0)
  const reviews = Number(product.review_count) || 0
  const rating = reviews > 0 ? Number(product.rating) || 0 : 0

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => {
      setAdded(null)
      setPicking(false)
    }, ADDED_MS)
    return () => clearTimeout(timer)
  }, [added])

  // The customer picks the size here, so the bag always holds the size they asked for.
  const addSize = (variant) => {
    addToCart({
      id: product.id,
      name: colour ? `${product.name} (${colour})` : product.name,
      price: variant.price || product.price,
      image_url: product.image_url,
      category_name: product.category_name,
      variant_id: variant.id,
      variant_name: colour ? `${variant.name} / ${colour}` : variant.name,
    })
    showToast(`Added ${product.name}, size ${variant.name}, to your bag`, 'success')
    setAdded(variant)
  }

  return (
    <article className="group flex w-full flex-col rounded-2xl border border-border bg-white p-1.5 shadow-soft transition-shadow hover:shadow-card sm:p-2">
      <div className="relative aspect-[19/20] w-full overflow-hidden rounded-xl bg-cream-deep">
        <Link prefetch={false} href={href} className="relative block h-full w-full">
          <Image
            src={imgSrc}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 768px) 50vw, 320px"
            onError={() => setImgSrc('/images/fallback.svg')}
            className={`object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105 ${
              soldOut ? 'opacity-60' : ''
            }`}
          />
        </Link>

        {(soldOut || product.badge) && (
          <span
            className={`absolute left-2.5 top-2.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide ${
              soldOut ? 'bg-white text-ink' : 'bg-gold text-ink'
            }`}
          >
            {soldOut ? 'Sold out' : product.badge}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleWishlist?.(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={isWishlisted}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-soft transition-transform hover:scale-110 sm:h-11 sm:w-11"
        >
          <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-[#FDB714] text-gold-bright' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3 sm:px-2">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="truncate text-[10px] font-extrabold uppercase tracking-[0.18em] text-gold sm:text-[11px]">
            {product.category_name}
          </span>
          <span
            className="flex items-center gap-1"
            aria-label={reviews > 0 ? `Rated ${rating} out of 5` : 'No reviews yet'}
          >
            <span className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${
                    star <= Math.round(rating)
                      ? 'fill-gold-bright text-gold-bright'
                      : 'fill-gray-200 text-gray-200'
                  }`}
                />
              ))}
            </span>
            {rating > 0 && (
              <span className="text-xs font-bold text-ink">{rating.toFixed(1)}</span>
            )}
            <span className="text-xs font-semibold text-muted">({reviews})</span>
          </span>
        </div>

        <Link
          prefetch={false}
          href={href}
          className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug text-ink transition-colors hover:text-gold sm:text-base"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-lg font-extrabold text-ink sm:text-xl">
            {formatPrice(product.price)}
          </span>
          {product.oldPrice > product.price && (
            <>
              <span className="text-xs text-muted line-through sm:text-sm">
                {formatPrice(product.oldPrice)}
              </span>
              <span className="rounded-full bg-[#FFF0C7] px-2 py-0.5 text-[11px] font-extrabold text-gold">
                {product.discount}
              </span>
            </>
          )}
        </div>

        {/* Colours, or the sizes once the bag button is pressed */}
        <div className="mt-auto pt-3">
          {added ? (
            <span
              role="status"
              className="flex h-11 animate-fade-in items-center justify-center gap-2 rounded-xl bg-gold text-sm font-extrabold text-ink"
            >
              <Check className="h-4 w-4" strokeWidth={3} />
              Size {added.name} added
            </span>
          ) : picking ? (
            <div className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <SizeButtons variants={variants} onPick={addSize} focusFirst />
              </div>
              <button
                type="button"
                onClick={() => setPicking(false)}
                aria-label="Close size choice"
                className="flex h-10 w-6 shrink-0 items-center justify-center text-muted hover:text-ink sm:h-11"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex h-11 items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {colours.map((item, i) => (
                  <button
                    key={`${item.name}-${i}`}
                    type="button"
                    onClick={() => setColourIndex(i)}
                    aria-label={`Colour ${item.name}`}
                    aria-pressed={i === colourIndex}
                    title={item.name}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border bg-white p-0.5 ${
                      i === colourIndex ? 'border-ink' : 'border-border'
                    }`}
                  >
                    <span
                      className="h-full w-full rounded-full border border-black/10"
                      style={{ backgroundColor: item.hex }}
                    />
                  </button>
                ))}
              </div>
              {variants.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setPicking(true)}
                  disabled={soldOut}
                  aria-label={soldOut ? 'Sold out' : `Add ${product.name} to bag`}
                  className="flex h-11 w-12 shrink-0 items-center justify-center rounded-xl bg-cream-deep text-ink transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ShoppingBag className="h-5 w-5" />
                </button>
              ) : (
                <Link
                  prefetch={false}
                  href={href}
                  aria-label={`View ${product.name}`}
                  className="flex h-11 w-12 shrink-0 items-center justify-center rounded-xl bg-cream-deep text-ink transition-colors hover:bg-gold"
                >
                  <ShoppingBag className="h-5 w-5" />
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
