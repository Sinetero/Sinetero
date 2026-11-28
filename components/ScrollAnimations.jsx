'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

// Sections and cards rise into view as the visitor scrolls to them. The Web
// Animations API is used, so no class or style on the page is changed and
// everything stays visible if this never runs.
const TARGETS = 'main .sn-section, main article, main [data-animate]'
const STAGGER_MS = 80

// A section with a row of cards animates the cards one after another;
// any other block animates as a whole.
function piecesOf(block) {
  if (!block.classList.contains('sn-section')) {
    const place = [...block.parentElement.children].indexOf(block)
    return [[block, (place % 4) * STAGGER_MS]]
  }

  const grids = [...block.querySelectorAll('.grid')].filter(
    (grid) => grid.children.length >= 3 && grid.children.length <= 12 && !grid.closest('form')
  )
  if (grids.length === 0) return [[block, 0]]

  const cards = grids.flatMap((grid) =>
    [...grid.children].map((card, i) => [card, Math.min(i, 5) * STAGGER_MS])
  )
  const headings = [...block.querySelectorAll('h2')]
    .filter((heading) => !grids.some((grid) => grid.contains(heading)))
    .map((heading) => [heading, 0])
  return [...headings, ...cards]
}

export default function ScrollAnimations() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname.startsWith('/admin')) return
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const seen = new WeakSet()
    const waiting = new Map()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const animation = waiting.get(entry.target)
          observer.unobserve(entry.target)
          waiting.delete(entry.target)
          if (!animation) continue
          // Nothing is left behind afterwards, so sticky and hover effects keep working.
          animation.onfinish = () => animation.cancel()
          animation.play()
        }
      },
      { rootMargin: '0px 0px -40px 0px' }
    )

    const prepare = () => {
      for (const block of document.querySelectorAll(TARGETS)) {
        // Sideways sliders and blocks that already animate themselves are left alone.
        if (block.closest('.no-scrollbar') || block.querySelector('.sn-reveal')) continue
        for (const [element, delay] of piecesOf(block)) {
          if (seen.has(element)) continue
          seen.add(element)
          // What is already on screen stays put, so nothing blinks.
          if (element.getBoundingClientRect().top < window.innerHeight) continue

          const animation = element.animate(
            [
              { opacity: 0, translate: '0 32px' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 700, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
          )
          animation.pause()
          waiting.set(element, animation)
          observer.observe(element)
        }
      }
    }

    // Content that arrives later is picked up too.
    let frame = requestAnimationFrame(prepare)
    const changes = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(prepare)
    })
    changes.observe(document.body, { childList: true, subtree: true })

    return () => {
      cancelAnimationFrame(frame)
      changes.disconnect()
      observer.disconnect()
      waiting.forEach((animation) => animation.cancel())
    }
  }, [pathname])

  return null
}
