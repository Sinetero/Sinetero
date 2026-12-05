'use client'

import React, { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  PackageSearch,
} from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/store'
import ColourDot from '@/components/ColourDot'

function parseItemVariants(variantName) {
  if (!variantName) return { size: 'Free Size', color: null }

  const trimmed = variantName.trim()
  if (!trimmed || trimmed.toLowerCase() === 'standard') {
    return { size: 'Free Size', color: null }
  }

  const SIZES = [
    'XXS',
    'XS',
    'S',
    'M',
    'L',
    'XL',
    '2XL',
    'XXL',
    '3XL',
    '4XL',
    '2-3Y',
    '4-5Y',
    '6-7Y',
    '8-9Y',
    '10-11Y',
    '12-13Y',
    'FREE SIZE',
    'OVERSIZED',
  ]

  // Case 1: "L / Black" or "L • Black"
  if (trimmed.includes(' / ') || trimmed.includes(' • ')) {
    const parts = trimmed.split(/\s*[\/•]\s*/)
    const part0Upper = parts[0].trim().toUpperCase()
    const part1Upper = (parts[1] || '').trim().toUpperCase()

    if (SIZES.includes(part0Upper)) {
      return { size: part0Upper, color: parts[1]?.trim() || null }
    }
    if (SIZES.includes(part1Upper)) {
      return { size: part1Upper, color: parts[0]?.trim() || null }
    }
    return { size: part0Upper, color: parts[1]?.trim() || null }
  }

  // Case 2: "Black - M" or "Color - Size" or "Size - Color"
  if (trimmed.includes(' - ')) {
    const parts = trimmed.split(' - ')
    const part0Upper = parts[0].trim().toUpperCase()
    const part1Upper = (parts[1] || '').trim().toUpperCase()

    if (SIZES.includes(part1Upper)) {
      return { size: part1Upper, color: parts[0].trim() }
    }
    if (SIZES.includes(part0Upper)) {
      return { size: part0Upper, color: parts[1].trim() }
    }
    return { size: part1Upper, color: parts[0].trim() }
  }

  // Case 3: Exactly a size (e.g. "M", "L", "XL")
  if (SIZES.includes(trimmed.toUpperCase())) {
    return { size: trimmed.toUpperCase(), color: null }
  }

  // Case 4: Starts with size (e.g. "L (Black)")
  const sizeMatch = trimmed.match(/^(XXS|XS|S|M|L|XL|2XL|XXL|3XL|4XL)\b/i)
  if (sizeMatch) {
    const s = sizeMatch[1].toUpperCase()
    const rem = trimmed
      .replace(sizeMatch[0], '')
      .replace(/[()/-]/g, '')
      .trim()
    return { size: s, color: rem || null }
  }

  // Case 5: If it's a color (e.g. "Black", "Acid Wash"), size is Free Size
  return { size: 'Free Size', color: trimmed }
}

const STEP_BUTTON =
  'flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink hover:text-white'

function CartItem({ item, onRemove, onQuantity, onClose }) {
  const { size, color } = parseItemVariants(item.variant_name)
  // Without a variant no size was picked, so the customer is asked to choose one.
  const needsSize = !item.variant_id

  return (
    <li className="flex gap-3.5 rounded-2xl border border-border bg-white p-3 shadow-soft">
      <div className="relative h-28 w-[88px] shrink-0 overflow-hidden rounded-xl bg-cream-deep">
        <Image
          src={item.image_url || '/images/fallback.svg'}
          alt={item.name}
          fill
          sizes="96px"
          className="object-cover object-top"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h4 className="line-clamp-2 text-sm font-bold leading-snug text-ink">{item.name}</h4>
          <button
            type="button"
            onClick={() => onRemove(item.cartItemId)}
            aria-label={`Remove ${item.name}`}
            className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {needsSize ? (
            <Link
              href={`/shop/${item.id}`}
              prefetch={false}
              onClick={onClose}
              className="rounded-full border border-dashed border-gold bg-[#FFF0C7] px-2.5 py-0.5 text-[11px] font-bold text-gold-dark hover:bg-gold hover:text-ink"
            >
              Size not selected · Choose
            </Link>
          ) : (
            <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
              Size {size}
            </span>
          )}
          {color && (
            <span className="rounded-full bg-cream-deep px-2.5 py-0.5 text-[11px] font-semibold text-ink">
              <ColourDot productId={item.id} variant={color} />
              {color}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="flex items-center rounded-full border border-border p-0.5">
            <button
              type="button"
              onClick={() => onQuantity(item.cartItemId, item.quantity - 1)}
              aria-label="Decrease quantity"
              className={STEP_BUTTON}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 select-none text-center text-sm font-extrabold text-ink">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantity(item.cartItemId, item.quantity + 1)}
              aria-label="Increase quantity"
              className={STEP_BUTTON}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="text-right">
            <span className="block font-display text-lg font-extrabold leading-tight text-ink">
              {formatPrice(item.price * item.quantity)}
            </span>
            {item.quantity > 1 && (
              <span className="block text-[11px] text-muted">{formatPrice(item.price)} each</span>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

export default function CartDrawer({ isOpen, onClose, shipping }) {
  const { cart, removeFromCart, updateQuantity, cartTotal, cartCount } = useCart()

  const flatRate = shipping?.flat_rate ?? 99
  const freeThreshold = shipping?.free_threshold ?? 1999
  const onlineDiscount = shipping?.online_discount ?? 0

  const progress = Math.min(100, Math.round((cartTotal / freeThreshold) * 100))
  const shortBy = Math.max(0, freeThreshold - cartTotal)
  const shippingCost = shortBy === 0 ? 0 : flatRate

  // Lock body scroll and listen for Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100000] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div onClick={onClose} className="absolute inset-0 bg-ink/65 backdrop-blur-sm" />

      <div className="absolute inset-y-0 right-0 flex max-w-full">
        <div
          className="relative flex w-screen max-w-[94vw] flex-col overflow-hidden rounded-l-3xl bg-cream shadow-2xl sm:max-w-md lg:max-w-[470px]"
          style={{ animation: 'drawerSlideLeft 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
        >
          {/* Header and free shipping progress */}
          <div className="shrink-0 bg-ink px-5 pb-5 pt-4 text-white sm:px-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold text-ink">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-extrabold leading-tight">My Cart</h2>
                  <p className="text-xs text-white/65">
                    {cartCount} {cartCount === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-gold hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="mt-4 rounded-2xl bg-white/[0.07] p-3.5">
                <p className="flex items-center gap-2 text-sm">
                  {shortBy === 0 ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" strokeWidth={3} />
                      <span className="font-bold text-emerald-300">
                        You have unlocked free shipping
                      </span>
                    </>
                  ) : (
                    <>
                      <Truck className="h-4 w-4 text-gold-bright" />
                      <span className="text-white/85">
                        Add <strong className="text-white">{formatPrice(shortBy)}</strong> more for{' '}
                        <strong className="text-gold-bright">free shipping</strong>
                      </span>
                    </>
                  )}
                </p>
                <div
                  role="progressbar"
                  aria-label="Progress to free shipping"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      shortBy === 0 ? 'bg-emerald-400' : 'bg-gold'
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {cart.length === 0 ? (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center px-4 text-center">
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF0C7] text-gold">
                  <ShoppingBag className="h-9 w-9" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-extrabold text-ink">
                  Your cart is empty
                </h3>
                <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-muted">
                  Pick a hoodie you love and it will show up here.
                </p>
                <Link
                  href="/shop"
                  prefetch={false}
                  onClick={onClose}
                  className="mt-6 rounded-full bg-ink px-8 py-3.5 text-sm font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                >
                  Start shopping
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {cart.map((item) => (
                  <CartItem
                    key={item.cartItemId}
                    item={item}
                    onRemove={removeFromCart}
                    onQuantity={updateQuantity}
                    onClose={onClose}
                  />
                ))}
              </ul>
            )}
          </div>

          {/* Totals and checkout */}
          {cart.length > 0 && (
            <div className="shrink-0 rounded-t-3xl border-t border-border bg-white p-5 shadow-[0_-10px_30px_-18px_rgba(11,23,39,0.35)]">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd className="font-bold text-ink">{formatPrice(cartTotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Shipping</dt>
                  <dd className={`font-bold ${shippingCost === 0 ? 'text-emerald-600' : 'text-ink'}`}>
                    {shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-dashed border-border pt-2.5">
                  <dt className="font-extrabold text-ink">Estimated total</dt>
                  <dd className="font-display text-2xl font-extrabold text-ink">
                    {formatPrice(cartTotal + shippingCost)}
                  </dd>
                </div>
              </dl>
              <p className="mt-1 text-[11px] text-muted">
                Payment charges and coupons, if any, are applied at checkout.
              </p>
              {onlineDiscount > 0 && (
                <p className="mt-1 text-xs font-semibold text-emerald-600">
                  Extra {onlineDiscount}% off on online payments
                </p>
              )}

              <Link
                prefetch={false}
                href="/checkout"
                onClick={onClose}
                className="group mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
              >
                Proceed to checkout
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 w-full py-2.5 text-sm font-bold text-muted transition-colors hover:text-ink"
              >
                Continue shopping
              </button>

              <div className="flex items-center justify-center gap-5 border-t border-border pt-3 text-[11px] font-semibold text-muted">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                  Secure checkout
                </span>
                <span className="flex items-center gap-1.5">
                  <PackageSearch className="h-3.5 w-3.5 text-gold" />
                  Order tracking
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
