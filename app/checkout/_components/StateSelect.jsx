'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'

// A searchable dropdown in the site theme, used instead of the browser's list.
export default function StateSelect({ value, options, onChange, className = '' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const box = useRef(null)
  const trigger = useRef(null)
  const list = useRef(null)

  const words = query.trim().toLowerCase()
  const shown = options.filter((name) => name.toLowerCase().includes(words))

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  const choose = (name) => {
    onChange(name)
    close()
    trigger.current?.focus()
  }

  const show = () => {
    setActive(Math.max(0, options.indexOf(value)))
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const outside = (event) => {
      if (!box.current?.contains(event.target)) close()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // Keeps the highlighted state visible while moving through the list.
  useEffect(() => {
    if (!open) return
    const menu = list.current
    const item = menu?.children[active]
    if (!item) return
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight
    }
  }, [open, active, words])

  const handleKey = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => Math.min(i + 1, shown.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter') {
      // Never submits the order form from inside the list.
      event.preventDefault()
      if (shown[active]) choose(shown[active])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
      trigger.current?.focus()
    } else if (event.key === 'Tab') {
      close()
    }
  }

  return (
    <div ref={box} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => (open ? close() : show())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={value ? `State: ${value}` : 'Select state'}
        className={`${className} flex items-center justify-between gap-2 text-left ${
          open ? '!border-gold-bright !bg-white ring-2 ring-gold-bright/30' : ''
        }`}
      >
        <span className={`truncate ${value ? '' : 'font-medium text-muted/70'}`}>
          {value || 'Select state'}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-[min(280px,82vw)] animate-fade-in overflow-hidden rounded-2xl border border-border bg-white shadow-card md:left-0 md:right-auto md:w-full md:min-w-[260px]">
          <div className="border-b border-border p-2">
            <div className="flex items-center gap-2 rounded-xl bg-cream px-3">
              <Search className="h-4 w-4 shrink-0 text-muted" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                onKeyDown={handleKey}
                aria-label="Search state"
                aria-controls="state-options"
                aria-activedescendant={shown[active] ? `state-${active}` : undefined}
                placeholder="Search state"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted focus:outline-none"
              />
            </div>
          </div>

          <ul
            ref={list}
            id="state-options"
            role="listbox"
            className="relative max-h-64 overflow-y-auto p-1.5"
          >
            {shown.map((name, i) => {
              const selected = name === value
              return (
                <li
                  key={name}
                  id={`state-${i}`}
                  role="option"
                  aria-selected={selected}
                  onPointerMove={() => setActive(i)}
                  onClick={() => choose(name)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink ${
                    selected ? 'bg-gold' : i === active ? 'bg-[#FFF0C7]' : ''
                  }`}
                >
                  {name}
                  {selected && <Check className="h-4 w-4 shrink-0" strokeWidth={3} />}
                </li>
              )
            })}
          </ul>

          {shown.length === 0 && (
            <p className="px-4 pb-4 pt-1 text-sm text-muted">No state found.</p>
          )}
        </div>
      )}
    </div>
  )
}
