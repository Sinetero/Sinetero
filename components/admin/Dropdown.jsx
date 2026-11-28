'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

const ITEM_HEIGHT = 44

// A styled replacement for <select>. The list is placed above the page, so it is
// never cut off, and opens upwards when there is no room below.
export default function Dropdown({
  value,
  options,
  onChange,
  label,
  disabled = false,
  className = 'border-cream-line bg-white text-ink',
}) {
  const [menu, setMenu] = useState(null)
  const button = useRef(null)
  const list = useRef(null)
  const current = options.find((option) => option.value === value) || options[0]

  const open = () => {
    const box = button.current.getBoundingClientRect()
    const height = options.length * ITEM_HEIGHT + 16
    const above = window.innerHeight - box.bottom < height + 8 && box.top > height
    const width = Math.max(box.width, 190)
    setMenu({
      width,
      left: Math.max(8, Math.min(box.left, window.innerWidth - width - 8)),
      ...(above ? { bottom: window.innerHeight - box.top + 6 } : { top: box.bottom + 6 }),
    })
  }

  const close = () => {
    setMenu(null)
    button.current?.focus({ preventScroll: true })
  }

  const pick = (next) => {
    close()
    if (next !== value) onChange(next)
  }

  useEffect(() => {
    if (!menu) return
    list.current?.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true })

    const clickOutside = (event) => {
      if (!list.current?.contains(event.target) && !button.current?.contains(event.target)) {
        setMenu(null)
      }
    }
    // The list does not follow the button, so it closes when the page moves.
    const moved = (event) => {
      if (!list.current?.contains(event.target)) setMenu(null)
    }
    document.addEventListener('mousedown', clickOutside)
    window.addEventListener('scroll', moved, true)
    window.addEventListener('resize', moved)
    return () => {
      document.removeEventListener('mousedown', clickOutside)
      window.removeEventListener('scroll', moved, true)
      window.removeEventListener('resize', moved)
    }
  }, [menu])

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Tab') {
      setMenu(null)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const items = [...list.current.querySelectorAll('[role="option"]')]
      const step = event.key === 'ArrowDown' ? 1 : -1
      const index = items.indexOf(document.activeElement)
      items[(index + step + items.length) % items.length]?.focus()
    }
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => (menu ? setMenu(null) : open())}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={Boolean(menu)}
        aria-label={`${label}: ${current?.label}`}
        className={`flex h-11 w-full min-w-0 items-center gap-2 rounded-xl border px-3 text-sm font-extrabold transition-shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-gold-bright/30 disabled:cursor-not-allowed disabled:opacity-60 ${
          menu ? 'ring-4 ring-gold-bright/30' : ''
        } ${className}`}
      >
        {current?.dot && <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${current.dot}`} />}
        <span className="min-w-0 flex-1 truncate text-left">{current?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${menu ? 'rotate-180' : ''}`}
        />
      </button>

      {menu &&
        createPortal(
          <ul
            ref={list}
            role="listbox"
            aria-label={label}
            onKeyDown={onKeyDown}
            style={menu}
            className="fixed z-[999999] max-h-[70vh] animate-fade-in overflow-y-auto rounded-2xl border border-cream-line bg-white p-2 shadow-2xl"
          >
            {options.map((option) => {
              const selected = option.value === value
              return (
                <li key={option.value} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => pick(option.value)}
                    className={`flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-bold text-ink focus:outline-none ${
                      selected ? 'bg-[#FFF3D1]' : 'hover:bg-cream focus-visible:bg-cream'
                    }`}
                  >
                    {option.dot && (
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${option.dot}`} />
                    )}
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {selected && <Check className="h-4 w-4 shrink-0" strokeWidth={3} />}
                  </button>
                </li>
              )
            })}
          </ul>,
          document.body
        )}
    </>
  )
}
