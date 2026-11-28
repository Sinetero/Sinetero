'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpDown, Check, ChevronDown } from 'lucide-react'

const SORT_OPTIONS = [
  ['newest', 'Newest First'],
  ['price-asc', 'Price: Low to High'],
  ['price-desc', 'Price: High to Low'],
  ['rating', 'Top Rated'],
  ['discount', 'Biggest Discount'],
]

// A dropdown in the site colours. Works with mouse, touch and keyboard.
export default function SortMenu({
  value,
  onChange,
  options = SORT_OPTIONS,
  label = 'Sort products',
  Icon = ArrowUpDown,
}) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const trigger = useRef(null)
  const list = useRef(null)

  const current = options.find(([key]) => key === value) || options[0]

  useEffect(() => {
    if (!open) return
    list.current?.querySelector('[aria-selected="true"]')?.focus()

    const closeOnOutside = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    return () => document.removeEventListener('pointerdown', closeOnOutside)
  }, [open])

  const choose = (key) => {
    onChange(key)
    setOpen(false)
    trigger.current?.focus()
  }

  const handleKeys = (event) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      trigger.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return setOpen(true)
      const items = Array.from(list.current.querySelectorAll('[role="option"]'))
      const step = event.key === 'ArrowDown' ? 1 : -1
      const from = items.indexOf(document.activeElement)
      items[(from + step + items.length) % items.length].focus()
    }
  }

  return (
    <div ref={root} className="relative" onKeyDown={handleKeys}>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((was) => !was)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}, ${current[1]} selected`}
        className={`flex h-11 items-center gap-2.5 rounded-full border bg-white pl-4 pr-3.5 text-sm font-bold text-ink transition-colors ${
          open ? 'border-ink' : 'border-border hover:border-ink'
        }`}
      >
        <Icon className="h-4 w-4 text-gold" />
        <span className="whitespace-nowrap">{current[1]}</span>
        <ChevronDown className={`h-4 w-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          ref={list}
          role="listbox"
          aria-label={label}
          className="absolute right-0 top-[calc(100%+8px)] z-30 w-60 animate-fade-in rounded-2xl border border-border bg-white p-1.5 shadow-card"
        >
          {options.map(([key, text]) => {
            const selected = key === current[0]
            return (
              <button
                key={key}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => choose(key)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold outline-none transition-colors ${
                  selected
                    ? 'bg-ink text-white focus-visible:ring-2 focus-visible:ring-gold-bright'
                    : 'text-ink hover:bg-[#FFF0C7] focus-visible:bg-[#FFF0C7]'
                }`}
              >
                {text}
                {selected && <Check className="h-4 w-4 text-gold-bright" strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
