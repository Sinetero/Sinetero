'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Wait for the scrolling to stop before jumping between the copies.
const SETTLE_MS = 140

// The distance from one card to the next.
const stepOf = (track) =>
  track.children.length > 1 ? track.children[1].offsetLeft - track.children[0].offsetLeft : 0

// A sideways swiper that plays by itself and never reaches an end. It loops by
// showing three copies of the cards and keeping the view inside the middle one,
// so a jump of one full set is invisible. With `always` it loops even when every
// card already fits on the screen.
export function useLoopSlider(count, { interval = 3500, always = false } = {}) {
  const row = useRef(null)
  const paused = useRef(false)
  const touching = useRef(false)
  const settle = useRef(null)
  const current = useRef(0)
  const [loop, setLoop] = useState(false)
  const [active, setActive] = useState(0)

  const recentre = useCallback(() => {
    const track = row.current
    if (!track || !loop || touching.current) return
    const step = stepOf(track)
    if (!step) return
    const set = count * step
    let left = track.scrollLeft
    while (left < set - step / 2) left += set
    while (left >= 2 * set - step / 2) left -= set
    if (Math.abs(left - track.scrollLeft) > 1) track.scrollTo({ left, behavior: 'instant' })
  }, [count, loop])

  useEffect(() => {
    const measure = () => {
      const track = row.current
      if (!track) return
      setLoop(count > 1 && (always || count * stepOf(track) > track.clientWidth + 40))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [count, always])

  // Start in the middle copy, and stay on the same card when the screen changes.
  useEffect(() => {
    const place = () => {
      const track = row.current
      if (!track) return
      const left = loop ? (count + current.current) * stepOf(track) : 0
      track.scrollTo({ left, behavior: 'instant' })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [count, loop])

  const slide = useCallback((direction) => {
    const track = row.current
    if (track) track.scrollBy({ left: direction * stepOf(track), behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (!loop) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (!paused.current && !touching.current && !document.hidden) slide(1)
    }, interval)
    return () => clearInterval(timer)
  }, [loop, slide, interval])

  useEffect(() => () => clearTimeout(settle.current), [])

  const settleSoon = () => {
    clearTimeout(settle.current)
    settle.current = setTimeout(recentre, SETTLE_MS)
  }

  const goTo = (index) => {
    const track = row.current
    if (track) track.scrollTo({ left: (count + index) * stepOf(track), behavior: 'smooth' })
  }

  const release = () => {
    touching.current = false
    settleSoon()
  }

  // Spread on the element around the swiper: playing stops while the visitor is
  // pointing at it or tabbing through it.
  const pauseProps = {
    onPointerEnter: (e) => {
      if (e.pointerType === 'mouse') paused.current = true
    },
    onPointerLeave: () => {
      paused.current = false
    },
    onFocus: () => {
      paused.current = true
    },
    onBlur: () => {
      paused.current = false
    },
  }

  // Spread on the scrolling row itself.
  const trackProps = {
    ref: row,
    onScroll: () => {
      const track = row.current
      const step = track ? stepOf(track) : 0
      if (!step) return
      const index = ((Math.round(track.scrollLeft / step) % count) + count) % count
      current.current = index
      setActive(index)
      settleSoon()
    },
    onTouchStart: () => {
      touching.current = true
    },
    onTouchEnd: release,
    onTouchCancel: release,
  }

  // The middle copy is the real one; the others are hidden from screen readers.
  const copies = loop ? [0, 1, 2] : [1]

  return { loop, active, copies, slide, goTo, pauseProps, trackProps }
}
