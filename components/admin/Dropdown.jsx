'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

const ITEM_HEIGHT = 44

// A styled replacement for <select>. The list is placed above the page, so it is
// never cut off, and opens upwards when there is no room below.
// Give it value and onChange, or defaultValue when a form only needs the result.
// With a name, the choice is sent with the form, and required is checked.
export default function Dropdown({
  value: controlled,
  defaultValue,
  options,
  onChange,
  label,
  name,
  id,
  required = false,
  disabled = false,
  className = 'border-cream-line bg-white text-ink',
  wrapperClassName = '',
}) {
  const [own, setOwn] = useState(defaultValue)
  const value = controlled === undefined ? own : controlled
  const [menu, setMenu] = useState(null)
  const button = useRef(null)
  const list = useRef(null)
  const current = options.find((option) => option.value === value) || options[0]

  const open = () => {
    const box = button.current.getBoundingClientRect()
    // Rows plus the padding and border around them, so a short list never scrolls.
    const height = options.length * ITEM_HEIGHT + 18
    const roomBelow = window.innerHeight - box.bottom - 14
    const roomAbove = box.top - 14
    const above = roomBelow < Math.min(height, 320) && roomAbove > roomBelow
    const width = Math.max(box.width, 190)
    setMenu({
      width,
      maxHeight: Math.min(height, above ? roomAbove : roomBelow, 360),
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
    if (next === value) return
    setOwn(next)
    onChange?.(next)
  }

  useEffect(() => {
    if (!menu) return
    const chosen = list.current?.querySelector('[aria-selected="true"]')
    if (chosen) {
      // Scrolls only the list, so a long list opens at the chosen row.
      list.current.scrollTop = chosen.offsetTop - list.current.clientHeight / 2 + ITEM_HEIGHT / 2
      chosen.focus({ preventScroll: true })
    }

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
    <div className={`relative min-w-0 ${wrapperClassName}`}>
      {name && (
        // Not seen. It carries the value to the form and the browser's "required" check.
        <select
          name={name}
          value={current?.value ?? ''}
          onChange={() => {}}
          required={required}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
        >
          <option value={current?.value ?? ''}>{current?.label}</option>
        </select>
      )}
      <button
        ref={button}
        id={id}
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
            className="dropdown-list fixed z-[999999] animate-fade-in overflow-y-auto rounded-2xl border border-cream-line bg-white p-2 shadow-2xl"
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
                    title={option.label}
                    className={`flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-bold focus:outline-none ${
                      selected
                        ? 'bg-ink text-white focus-visible:ring-2 focus-visible:ring-gold-bright'
                        : 'text-ink hover:bg-[#FFF0C7] focus-visible:bg-[#FFF0C7]'
                    }`}
                  >
                    {option.dot && (
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${option.dot}`} />
                    )}
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-gold-bright" strokeWidth={3} />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>,
          document.body
        )}
    </div>
  )
}
