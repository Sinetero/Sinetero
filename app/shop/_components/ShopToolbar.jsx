'use client'

import React from 'react'
import Link from 'next/link'
import { ChevronRight, LayoutGrid, List, SlidersHorizontal } from 'lucide-react'
import SortMenu from './SortMenu'

const VIEWS = [
  ['grid4', LayoutGrid, 'Grid view'],
  ['list', List, 'List view'],
]

export default function ShopToolbar({
  currentCategoryName,
  filteredProductsCount,
  rangeStart,
  rangeEnd,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  onOpenMobileFilter,
  activeFilterCount,
}) {
  const showingAll = currentCategoryName === 'All Products'

  return (
    <div className="flex flex-col gap-4 py-6 md:flex-row md:items-end md:justify-between md:py-8">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold">
          <Link prefetch={false} href="/" className="text-muted transition-colors hover:text-ink">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted" />
          <Link
            prefetch={false}
            href="/shop"
            className={`transition-colors hover:text-gold ${showingAll ? 'text-gold' : 'text-muted'}`}
          >
            Shop
          </Link>
          {!showingAll && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-muted" />
              <span className="max-w-[160px] truncate text-gold">{currentCategoryName}</span>
            </>
          )}
        </nav>
        <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink md:text-4xl">
          {currentCategoryName}
        </h2>
        <p className="mt-1 text-sm text-muted" aria-live="polite">
          {filteredProductsCount === 0
            ? 'No products to show'
            : `Showing ${rangeStart}–${rangeEnd} of ${filteredProductsCount} products`}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 md:justify-end">
        <button
          type="button"
          onClick={onOpenMobileFilter}
          className="flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-white lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4 text-gold-bright" />
          Filters
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[11px] text-ink">
              {activeFilterCount}
            </span>
          )}
        </button>

        <SortMenu value={sortBy} onChange={onSortChange} />

        <div className="hidden h-11 items-center gap-1 rounded-full border border-border bg-white p-1 sm:flex">
          {VIEWS.map(([mode, Icon, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onViewModeChange(mode)}
              aria-label={label}
              aria-pressed={viewMode === mode}
              title={label}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                viewMode === mode ? 'bg-ink text-gold-bright' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
