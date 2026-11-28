'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Ban,
  Banknote,
  Box,
  Check,
  Droplets,
  Gift,
  Layers,
  PackageSearch,
  Shirt,
  Star,
  Sun,
  Truck,
} from 'lucide-react'
import ProductReviews from './ProductReviews'
import { formatPrice } from '@/lib/store'

// Product information entries with these labels belong to the "Fabric & Care" tab.
const FABRIC_LABEL = /fabric|material|care|wash|gsm/i

const isAmount = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))

const CARD = 'rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-7'

// The same wording as the shipping policy page.
const STEPS = [
  ['Place your order', 'Choose your size and check out.'],
  ['We prepare it', 'Orders are prepared after confirmation.'],
  ['Track your parcel', 'Follow it in My Orders in your account.'],
]

// A picture for each sentence of the care instructions.
const CARE_ICONS = [
  [/bleach/i, Ban],
  [/iron/i, Shirt],
  [/wash/i, Droplets],
  [/dry|shade/i, Sun],
]
const careIcon = (line) => CARE_ICONS.find(([pattern]) => pattern.test(line))?.[1] || Check

function Heading({ children }) {
  return (
    <>
      <h3 className="font-display text-xl font-extrabold text-ink sm:text-2xl">{children}</h3>
      <span className="mt-2 block h-1 w-12 rounded-full bg-gold" />
    </>
  )
}

export default function ProductTabsSection({
  productId,
  productName,
  description,
  features,
  specifications,
  reviews = [],
  shipping = {},
  currentUser,
}) {
  const [activeTab, setActiveTab] = useState('details')
  const [liveReviewCount, setLiveReviewCount] = useState(reviews.length)

  React.useEffect(() => {
    setLiveReviewCount(reviews.length)
  }, [reviews.length])

  React.useEffect(() => {
    const handleOpenReviews = () => {
      setActiveTab('reviews')
      const el = document.getElementById('product-tabs')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    }
    const handleNewReview = () => {
      setLiveReviewCount((prev) => prev + 1)
    }

    window.addEventListener('sinetero-open-reviews-tab', handleOpenReviews)
    window.addEventListener('sinetero-review-added', handleNewReview)

    return () => {
      window.removeEventListener('sinetero-open-reviews-tab', handleOpenReviews)
      window.removeEventListener('sinetero-review-added', handleNewReview)
    }
  }, [])

  const text =
    description ||
    `The SINETERO ${productName}: premium comfort and a modern fit for everyday wear.`
  const highlights = Array.isArray(features) ? features.filter(Boolean) : []
  const specs = specifications || []
  const fabricSpecs = specs.filter((spec) => FABRIC_LABEL.test(spec.label || ''))
  const otherSpecs = specs.filter((spec) => !FABRIC_LABEL.test(spec.label || ''))
  const isCare = (spec) => /care|wash/i.test(spec.label || '')
  const materials = fabricSpecs.filter((spec) => !isCare(spec))
  // One line per sentence of the care instructions.
  const care = fabricSpecs
    .filter(isCare)
    .flatMap((spec) => String(spec.value || '').split(/(?<=\.)\s+/))
    .filter(Boolean)

  // Delivery charges come only from the dashboard settings.
  const delivery = [
    isAmount(shipping.flat_rate) && [Truck, formatPrice(shipping.flat_rate), 'Delivery charge'],
    Number(shipping.free_threshold) > 0 && [
      Gift,
      'Free Shipping',
      `On orders above ${formatPrice(shipping.free_threshold)}`,
    ],
    Number(shipping.cod_charge) > 0 && [
      Banknote,
      formatPrice(shipping.cod_charge),
      'Extra for cash on delivery',
    ],
    [PackageSearch, 'Order Tracking', 'Follow your parcel in My Orders'],
  ].filter(Boolean)

  const tabs = [
    ['details', Box, 'Product Details'],
    ['fabric', Layers, 'Fabric & Care'],
    ['shipping', Truck, 'Shipping & Delivery'],
    ['reviews', Star, `Reviews (${liveReviewCount})`],
  ]

  return (
    <div id="product-tabs" className="mt-8 scroll-mt-28 md:mt-10">
      <div
        role="tablist"
        className="grid grid-cols-2 gap-1.5 border-y border-border py-3 lg:grid-cols-4"
      >
        {tabs.map(([key, Icon, label]) => {
          const active = activeTab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={active}
              aria-controls="product-tab-panel"
              onClick={() => setActiveTab(key)}
              className={`flex items-center justify-center gap-2 rounded-2xl px-2 py-3 text-xs font-extrabold text-ink transition-colors sm:gap-3 sm:text-base ${
                active ? 'bg-[#FFF0C7]' : 'hover:bg-cream-deep'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" strokeWidth={1.8} />
              {label}
            </button>
          )
        })}
      </div>

      <div role="tabpanel" id="product-tab-panel" aria-labelledby={`tab-${activeTab}`} className="mt-5">
        {activeTab === 'details' && (
          <div
            className={`grid items-start gap-5 ${
              otherSpecs.length > 0 ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]' : ''
            }`}
          >
            <div className={CARD}>
              <Heading>About this product</Heading>
              <p className="mt-5 whitespace-pre-line leading-relaxed text-ink/80 sm:text-lg">
                {text}
              </p>

              {highlights.length > 0 && (
                <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {highlights.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3 rounded-2xl bg-[#FFF7E1] p-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold">
                        <Check className="h-4 w-4 text-ink" strokeWidth={3} />
                      </span>
                      <span className="text-sm font-bold text-ink">{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {otherSpecs.length > 0 && (
              <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-soft">
                <h3 className="flex items-center gap-3 bg-ink px-6 py-4 font-display text-lg font-extrabold text-white">
                  <Box className="h-6 w-6 text-gold-bright" strokeWidth={1.8} />
                  Product Information
                </h3>
                <dl>
                  {otherSpecs.map((spec, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-5 border-t border-border px-6 py-3.5 first:border-t-0 even:bg-cream"
                    >
                      <dt className="shrink-0 text-sm font-semibold text-muted">{spec.label}</dt>
                      <dd className="min-w-0 break-words text-right text-sm font-extrabold text-ink">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )}

        {activeTab === 'fabric' &&
          (fabricSpecs.length > 0 ? (
            <div
              className={`grid items-start gap-5 ${
                materials.length > 0 && care.length > 0 ? 'lg:grid-cols-[360px_minmax(0,1fr)]' : ''
              }`}
            >
              {materials.length > 0 && (
                <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-card sm:p-8">
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-16 -right-12 h-40 w-40 rounded-full bg-gold"
                  />
                  <Layers className="relative h-12 w-12 text-gold-bright" strokeWidth={1.4} />
                  <dl className="relative mt-5 space-y-5">
                    {materials.map((spec, idx) => (
                      <div key={idx}>
                        <dt className="text-xs font-extrabold uppercase tracking-[0.25em] text-white/60">
                          {spec.label}
                        </dt>
                        <dd className="mt-1 break-words font-display text-2xl font-extrabold">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {care.length > 0 && (
                <div className={CARD}>
                  <Heading>Care Instructions</Heading>
                  <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {care.map((line, idx) => {
                      const Icon = careIcon(line)
                      return (
                        <li
                          key={idx}
                          className="flex items-center gap-4 rounded-2xl border border-border bg-cream p-4"
                        >
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-gold">
                            <Icon className="h-6 w-6" strokeWidth={1.8} />
                          </span>
                          <span className="text-sm font-bold leading-snug text-ink">{line}</span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className={`${CARD} text-center text-sm text-muted`}>
              Fabric details for this product are being added.
            </p>
          ))}

        {activeTab === 'shipping' && (
          <div className="space-y-5">
            <ul className="grid grid-cols-2 gap-3 lg:flex lg:gap-5">
              {delivery.map(([Icon, value, label]) => (
                <li
                  key={label}
                  className="flex flex-col items-center rounded-3xl border border-border bg-white p-4 text-center shadow-soft transition-colors hover:border-gold-bright sm:p-7 lg:flex-1"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7] text-gold sm:h-16 sm:w-16">
                    <Icon className="h-7 w-7" strokeWidth={1.6} />
                  </span>
                  <span className="mt-4 font-display text-lg font-extrabold leading-tight text-ink sm:text-2xl">
                    {value}
                  </span>
                  <span className="mt-1 text-xs font-semibold text-muted sm:text-sm">{label}</span>
                </li>
              ))}
            </ul>

            <div className="rounded-3xl bg-ink p-6 text-white shadow-card sm:p-8">
              <ol className="grid gap-5 md:grid-cols-3">
                {STEPS.map(([title, note], idx) => (
                  <li key={title} className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold font-display font-extrabold text-ink">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <span className="block font-display text-lg font-extrabold">{title}</span>
                      <span className="mt-1 block text-sm text-white/70">{note}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Link
                href="/policies/shipping"
                prefetch={false}
                className="mt-6 inline-flex rounded-full border border-gold-bright px-6 py-2.5 text-sm font-extrabold text-gold-bright transition-colors hover:bg-gold hover:text-ink"
              >
                Read the Shipping Policy
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <ProductReviews productId={productId} initialReviews={reviews} currentUser={currentUser} />
        )}
      </div>
    </div>
  )
}
