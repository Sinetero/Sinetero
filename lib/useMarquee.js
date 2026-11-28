'use client'

import { useEffect, useRef } from 'react'

// Pixels moved every second.
const SPEED = 40
// After a finger or click lets go, wait this long before moving again.
const RESUME_MS = 2500
// A pointer that travels further than this is dragging, not clicking.
const DRAG_PX = 6

// A row that glides sideways for ever. The track must hold the same set of cards
// twice, so jumping back by half its width cannot be seen. It stops under the
// mouse, while pressed or focused, and can be dragged with a finger.
export function useMarquee() {
  const track = useRef(null)
  const offset = useRef(0)
  const hovered = useRef(false)
  const focused = useRef(false)
  const restUntil = useRef(0)
  const drag = useRef(null)

  const place = () => {
    const row = track.current
    if (!row) return
    const half = row.scrollWidth / 2
    if (half > 0) offset.current = ((offset.current % half) + half) % half
    row.style.transform = `translate3d(${-offset.current}px, 0, 0)`
  }

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame
    let before
    const tick = (now) => {
      // A long gap (a hidden tab) must not make the row jump.
      const seconds = Math.min(0.05, (now - (before ?? now)) / 1000)
      before = now
      const stopped =
        hovered.current || focused.current || drag.current?.down || now < restUntil.current
      if (!stopped) {
        offset.current += SPEED * seconds
        place()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const release = () => {
    if (!drag.current?.down) return
    drag.current.down = false
    restUntil.current = performance.now() + RESUME_MS
  }

  // Spread on the element around the track.
  const rowProps = {
    onPointerEnter: (event) => {
      if (event.pointerType === 'mouse') hovered.current = true
    },
    onPointerLeave: () => {
      hovered.current = false
      release()
    },
    onPointerDown: (event) => {
      drag.current = { down: true, moved: false, x: event.clientX, from: offset.current }
    },
    onPointerMove: (event) => {
      const held = drag.current
      if (!held?.down) return
      const across = event.clientX - held.x
      if (Math.abs(across) > DRAG_PX) held.moved = true
      if (!held.moved) return
      offset.current = held.from - across
      place()
    },
    onPointerUp: release,
    onPointerCancel: release,
    // Letting go after a drag must not open the card underneath.
    onClickCapture: (event) => {
      if (!drag.current?.moved) return
      event.preventDefault()
      event.stopPropagation()
      drag.current = null
    },
    onDragStart: (event) => event.preventDefault(),
    // Keyboard users: stop, and bring the focused card into view.
    onFocus: (event) => {
      if (!event.target.matches(':focus-visible')) return
      focused.current = true
      offset.current = event.target.offsetLeft
      place()
    },
    onBlur: () => {
      focused.current = false
    },
  }

  return { track, rowProps }
}
