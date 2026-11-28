'use client'

import { useEffect, useRef, useState } from 'react'
import SmartImage from '@/components/SmartImage'

const INTERVAL_MS = 5000
// Darker copies just behind the photo give it a slight thickness.
const DEPTH = [10, 5]
// Kept small on purpose: the effect should be felt more than seen.
const MAX_TILT_Y = 8
const MAX_TILT_X = 5
const SIZES = '(max-width: 768px) 100vw, 860px'

// The shop banner photos: they take turns, sway gently and lean towards the pointer.
export default function ShopHeroImage({ images }) {
  const tilt = useRef(null)
  const [active, setActive] = useState(0)

  // Restarts whenever the slide changes, so a clicked slide gets its full time.
  useEffect(() => {
    if (images.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setActive((i) => (i + 1) % images.length), INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [active, images.length])

  const follow = (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    tilt.current.style.transform = `rotateX(${-y * MAX_TILT_X * 2}deg) rotateY(${x * MAX_TILT_Y * 2}deg)`
  }

  const settle = () => {
    tilt.current.style.transform = ''
  }

  // Everything pivots on the bottom edge, so the photo stays flush with the banner.
  return (
    <div
      className="group absolute inset-0 touch-pan-y [perspective-origin:50%_100%] [perspective:1100px]"
      onPointerMove={follow}
      onPointerLeave={settle}
      onPointerCancel={settle}
    >
      <div
        ref={tilt}
        className="absolute inset-0 origin-bottom transition-transform duration-300 ease-out [transform-style:preserve-3d]"
      >
        <div className="absolute inset-0 origin-bottom animate-hero-sway [transform-style:preserve-3d] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {images.map((image, i) => (
            <div
              key={`${image.src}-${i}`}
              aria-hidden={i !== active}
              className={`absolute inset-0 transition-opacity duration-1000 [transform-style:preserve-3d] ${
                i === active ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {DEPTH.map((z) => (
                <div
                  key={z}
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom"
                  style={{ transform: `translateZ(${-z}px)` }}
                >
                  <SmartImage
                    src={image.src}
                    alt=""
                    sizes={SIZES}
                    className="!object-contain object-bottom brightness-50"
                  />
                </div>
              ))}
              <div className="absolute inset-0">
                <SmartImage
                  src={image.src}
                  alt={image.alt}
                  priority={i === 0}
                  sizes={SIZES}
                  className="!object-contain object-bottom drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && (
        <div className="absolute bottom-3 right-3 z-20 flex gap-2 md:right-0">
          {images.map((image, i) => (
            <button
              key={`${image.src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show banner photo ${i + 1}`}
              aria-current={i === active}
              className={`h-1.5 rounded-full transition-all ${
                i === active ? 'w-8 bg-gold-bright' : 'w-3 bg-white/50 hover:bg-white'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
