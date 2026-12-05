'use client'

import React, { useState } from 'react'
import { Check, ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { formatPrice } from '@/lib/store'
import CategoryThumb from './CategoryThumb'

const LIGHT_COLOURS = ['#ffffff', '#fff', '#e8e8e6', '#f5ebe6']

function Section({ title, open, onToggle, children }) {
  return (
    <div className="border-t border-border px-5 py-4">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-sm font-extrabold text-ink"
      >
        {title}
        <ChevronDown className={`h-4 w-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pt-3.5">{children}</div>}
    </div>
  )
}

export default function ShopSidebarFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  priceRange,
  onPriceChange,
  minPriceLimit,
  maxPriceLimit,
  availableSizes,
  selectedSizes,
  onToggleSize,
  availableColors,
  selectedColors,
  onToggleColor,
  inStockOnly,
  onToggleInStock,
  inStockCount,
  onResetFilters,
  hasActiveFilters,
}) {
  const [closed, setClosed] = useState({})
  const section = (key) => ({
    open: !closed[key],
    onToggle: () => setClosed((prev) => ({ ...prev, [key]: !prev[key] })),
  })

  // Categories without any product stay out of the way until something is added to them.
  const shownCategories = categories.filter(
    (cat) => cat.id === 'all' || cat.id === selectedCategory || categoryCounts[cat.id] > 0
  )

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
      <div className="flex items-center justify-between px-5 py-4">
        <span className="flex items-center gap-2.5 font-display text-lg font-extrabold text-ink">
          <SlidersHorizontal className="h-4 w-4 text-gold" />
          Filters
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1.5 text-xs font-bold text-gold hover:text-gold-dark"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      <Section title="Categories" {...section('categories')}>
        <div className="space-y-1">
          {shownCategories.map((cat) => {
            const selected = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                aria-pressed={selected}
                className={`flex w-full items-center gap-3 rounded-xl py-1.5 pl-1.5 pr-3 text-left text-sm font-semibold transition-colors ${
                  selected ? 'bg-ink text-white' : 'text-ink hover:bg-cream-deep'
                }`}
              >
                <CategoryThumb src={cat.image_url} />
                <span className="min-w-0 flex-1 truncate">{cat.name}</span>
                <span
                  className={`min-w-[28px] shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-bold ${
                    selected ? 'bg-gold text-ink' : 'bg-cream-deep text-muted'
                  }`}
                >
                  {categoryCounts[cat.id] || 0}
                </span>
              </button>
            )
          })}
        </div>
      </Section>

      <Section title="Price" {...section('price')}>
        <input
          type="range"
          aria-label="Maximum price"
          min={minPriceLimit}
          max={maxPriceLimit}
          step="100"
          value={priceRange[1]}
          onChange={(e) => onPriceChange(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-cream-deep accent-[#FDB714]"
        />
        <div className="mt-3 flex items-center justify-between text-xs font-bold">
          <span className="text-muted">{formatPrice(priceRange[0])}</span>
          <span className="rounded-full bg-ink px-3 py-1 text-white">
            Up to {formatPrice(priceRange[1])}
          </span>
        </div>
      </Section>

      <Section title="Size" {...section('size')}>
        {/* Kids sizes such as 10-11Y are longer, so they get wider boxes. */}
        <div
          className={`grid gap-1.5 ${
            availableSizes.some((size) => size.length > 4) ? 'grid-cols-4' : 'grid-cols-5'
          }`}
        >
          {availableSizes.map((size) => {
            const selected = selectedSizes.includes(size)
            return (
              <button
                key={size}
                type="button"
                onClick={() => onToggleSize(size)}
                aria-pressed={selected}
                className={`h-10 whitespace-nowrap rounded-lg border text-xs font-bold transition-colors ${
                  selected
                    ? 'border-ink bg-ink text-gold-bright'
                    : 'border-border text-ink hover:border-ink'
                }`}
              >
                {size}
              </button>
            )
          })}
        </div>
      </Section>

      {availableColors.length > 0 && (
        <Section title="Colour" {...section('color')}>
          <div className="flex flex-wrap gap-3">
            {availableColors.map((colour) => {
              const selected = selectedColors.includes(colour.name)
              return (
                <button
                  key={colour.name}
                  type="button"
                  onClick={() => onToggleColor(colour.name)}
                  aria-pressed={selected}
                  aria-label={colour.name}
                  title={colour.name}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border border-ink/15 transition-transform hover:scale-110 ${
                    selected ? 'ring-2 ring-ink ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: colour.hex }}
                >
                  {selected && (
                    <Check
                      className={`h-3.5 w-3.5 ${
                        LIGHT_COLOURS.includes(colour.hex.toLowerCase()) ? 'text-ink' : 'text-white'
                      }`}
                      strokeWidth={3}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </Section>
      )}

      <Section title="Availability" {...section('availability')}>
        <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onToggleInStock(e.target.checked)}
            className="h-4 w-4 cursor-pointer rounded accent-[#FDB714]"
          />
          In stock only ({inStockCount})
        </label>
      </Section>
    </div>
  )
}
