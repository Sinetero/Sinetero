'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

// Dimmed layer above the whole dashboard for popups. A click outside the box or
// the Escape key closes it.
export default function Overlay({ onClose, children }) {
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      onClick={(e) => e.target === e.currentTarget && close.current()}
      className="fixed inset-0 z-[999999] flex animate-fade-in items-center justify-center bg-ink/75 p-3 backdrop-blur-sm sm:p-5"
    >
      {children}
    </div>,
    document.body
  )
}
