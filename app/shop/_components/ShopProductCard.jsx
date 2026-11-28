'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Check, Heart, ShoppingBag, Star } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { slugify } from '@/lib/shopProducts'
import { formatPrice } from '@/lib/store'

// How long the "added" tick stays before the button comes back.
const ADDED_MS = 1600

const ACTION =
  'flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold sm:h-11 sm:text-sm'

const badgeTone = (badge) => {
  const text = badge.toLowerCase()
  if (text.includes('new')) return 'bg-gold text-ink'
  if (text.includes('hot') || text.includes('best')) return 'bg-[#EE9209] text-white'
  return 'bg-ink text-white'
}

export function SizeButtons({ variants, addedId, onPick, focusFirst }) {
  const firstOpen = variants.find((v) => v.stock > 0)?.id

  return (
    <div
      role="group"
      aria-label="Select size"
      className="flex h-10 animate-fade-in gap-1 sm:h-11"
    >
      {variants.map((variant) => {
        const added = variant.id === addedId
        const soldOut = variant.stock <= 0
        return (
          <button
            key={variant.id}
            type="button"
            autoFocus={focusFirst && variant.id === firstOpen}
            disabled={soldOut}
            onClick={() => onPick(variant)}
            aria-label={soldOut ? `Size ${variant.name} sold out` : `Add size ${variant.name} to bag`}
            className={`flex flex-auto items-center justify-center whitespace-nowrap rounded-lg border px-0.5 text-[11px] font-bold transition-colors sm:text-xs ${
              added
                ? 'border-ink bg-ink text-gold-bright'
                : 'border-ink/15 bg-white text-ink hover:border-ink hover:bg-ink hover:text-white'
            } disabled:cursor-not-allowed disabled:border-border disabled:bg-cream-deep disabled:text-muted disabled:line-through`}
          >
            {added ? <Check className="h-4 w-4" strokeWidth={3} /> : variant.name}
          </button>
        )
      })}
    </div>
  )
}

export default function ShopProductCard({
  product,
  isWishlisted = false,
  onToggleWishlist,
  viewMode = 'grid4',
}) {
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const [colourIndex, setColourIndex] = useState(0)
  const [picking, setPicking] = useState(false)
  const [added, setAdded] = useState(null)
  const [imgSrc, setImgSrc] = useState(product.image_url)

  const isList = viewMode === 'list'
  const href = `/shop/${product.slug || slugify(product.name) || product.id}`
  const colours = product.colors || []
  const colour = colours[colourIndex]?.name
  const allVariants = product.variants || []
  // With several colours, only offer the sizes of the chosen one.
  const ofColour = colour
    ? allVariants.filter((v) => v.label?.toLowerCase().includes(colour.toLowerCase()))
    : []
  const variants = ofColour.length ? ofColour : allVariants
  const soldOut = variants.length > 0 && !product.in_stock
  const reviews = Number(product.review_count) || 0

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

  let action
  if (variants.length === 0) {
    action = (
      <Link prefetch={false} href={href} className={`${ACTION} bg-ink text-white`}>
        View product
      </Link>
    )
  } else if (soldOut) {
    action = <span className={`${ACTION} bg-cream-deep text-muted`}>Sold out</span>
  } else if (isList) {
    action = (
      <div className="max-w-xs">
        <SizeButtons variants={variants} addedId={added?.id} onPick={addSize} />
      </div>
    )
  } else if (added) {
    action = (
      <span role="status" className={`${ACTION} animate-fade-in bg-gold text-ink`}>
        <Check className="h-4 w-4" strokeWidth={3} />
        Size {added.name} added
      </span>
    )
  } else if (picking) {
    action = <SizeButtons variants={variants} onPick={addSize} focusFirst />
  } else {
    action = (
      <button
        type="button"
        onClick={() => setPicking(true)}
        className={`${ACTION} group/add bg-ink text-white transition-colors hover:bg-gold hover:text-ink`}
      >
        <ShoppingBag className="h-4 w-4 text-gold-bright group-hover/add:text-ink" />
        Add to Bag
      </button>
    )
  }

  return (
    <article
      onMouseLeave={() => setPicking(false)}
      className={`group flex rounded-2xl border border-border bg-white p-2 transition-all duration-300 hover:border-ink/20 hover:shadow-card sm:p-2.5 ${
        isList ? 'flex-col sm:flex-row' : 'flex-col hover:-translate-y-1'
      }`}
    >
      <div
        className={`relative aspect-[4/5] overflow-hidden rounded-xl bg-cream-deep ${
          isList ? 'w-full shrink-0 sm:w-48' : 'w-full'
        }`}
      >
        <Link prefetch={false} href={href} className="relative block h-full w-full">
          <Image
            src={imgSrc}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 768px) 50vw, 360px"
            onError={() => setImgSrc('/images/fallback.svg')}
            className={`object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105 ${
              soldOut ? 'opacity-60' : ''
            }`}
          />
        </Link>

        {(soldOut || product.badge) && (
          <span
            className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
              soldOut ? 'bg-white text-ink' : badgeTone(product.badge)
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
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink shadow-soft transition-transform hover:scale-110 sm:h-9 sm:w-9"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#FDB714] text-gold-bright' : ''}`} />
        </button>
      </div>

      <div className={`flex flex-1 flex-col ${isList ? 'px-2 py-3 sm:px-6' : 'px-1 pb-1 pt-3 sm:px-1.5'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-extrabold uppercase tracking-[0.18em] text-gold">
            {product.category_name}
          </span>
          {colours.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 pr-0.5">
              {colours.map((item, i) => (
                <button
                  key={`${item.name}-${i}`}
                  type="button"
                  onClick={() => setColourIndex(i)}
                  aria-label={`Colour ${item.name}`}
                  aria-pressed={i === colourIndex}
                  title={item.name}
                  className={`h-3.5 w-3.5 rounded-full border border-ink/15 ${
                    colours.length > 1 && i === colourIndex ? 'ring-2 ring-ink/60 ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: item.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <Link
          prefetch={false}
          href={href}
          className={`mt-1.5 font-bold leading-snug text-ink transition-colors hover:text-gold ${
            isList ? 'text-lg' : 'line-clamp-2 text-sm sm:text-base'
          }`}
        >
          {product.name}
        </Link>

        {reviews > 0 && (
          <span className="mt-1 flex items-center gap-1 text-xs font-bold text-ink">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            {Number(product.rating).toFixed(1)}
            <span className="font-semibold text-muted">({reviews})</span>
          </span>
        )}

        {isList && (
          <p className="mt-1.5 line-clamp-2 max-w-xl text-sm text-muted">
            {product.description || 'Premium comfort with a modern fit.'}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
          <span className="font-display text-lg font-extrabold text-ink sm:text-xl">
            {formatPrice(product.price)}
          </span>
          {product.oldPrice > product.price && (
            <>
              <span className="text-xs text-muted line-through">
                {formatPrice(product.oldPrice)}
              </span>
              <span className="text-xs font-bold text-gold">{product.discount}</span>
            </>
          )}
        </div>

        <div className="mt-3">{action}</div>
      </div>
    </article>
  )
}
