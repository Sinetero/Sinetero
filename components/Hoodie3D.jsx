'use client'

import { useRef } from 'react'
import SmartImage from '@/components/SmartImage'
import { siteImage } from '@/lib/assets'

const HOODIE = siteImage('home/signature-hoodie.webp')
// Darker copies stacked behind the photo give the hoodie a visible thickness.
const DEPTH = [12, 10, 8, 6, 4, 2]
const MAX_TILT = 20

const at = (z) => ({ transform: `translateZ(${z}px)` })

function Digit() {
  return (
    <span
      aria-hidden="true"
      className="font-display text-[140px] font-black leading-none text-[#D3D7E0] sm:text-[260px] lg:text-[300px]"
    >
      4
    </span>
  )
}

// The "404" picture: a hoodie stands in for the zero. It floats and swings by itself,
// and tilts towards the pointer.
export default function Hoodie3D() {
  const tilt = useRef(null)

  const follow = (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    tilt.current.style.transform = `rotateX(${-y * MAX_TILT}deg) rotateY(${x * MAX_TILT * 2}deg)`
  }

  const settle = () => {
    tilt.current.style.transform = ''
  }

  return (
    <div
      className="group relative flex touch-pan-y select-none items-center justify-center"
      onPointerMove={follow}
      onPointerLeave={settle}
      onPointerCancel={settle}
    >
      <Digit />

      <div className="relative z-10 -mx-5 w-[180px] shrink-0 sm:-mx-8 sm:w-[250px] lg:w-[290px]">
        {/* Shadow on the floor, shrinking as the hoodie lifts */}
        <div aria-hidden="true" className="absolute inset-x-0 -bottom-3 flex justify-center">
          <div className="h-4 w-3/4 animate-hoodie-shadow rounded-[100%] bg-ink/30 blur-md motion-reduce:animate-none" />
        </div>

        <div className="[perspective:900px]">
          <div
            ref={tilt}
            className="transition-transform duration-200 ease-out [transform-style:preserve-3d]"
          >
            <div className="relative aspect-[900/1076] animate-hoodie-3d [transform-style:preserve-3d] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {DEPTH.map((z) => (
                <div key={z} aria-hidden="true" className="absolute inset-0" style={at(-z)}>
                  <SmartImage
                    src={HOODIE}
                    alt=""
                    sizes="290px"
                    className="!object-contain brightness-50"
                  />
                </div>
              ))}
              <div className="absolute inset-0" style={at(0)}>
                <SmartImage
                  src={HOODIE}
                  alt=""
                  priority
                  sizes="290px"
                  className="!object-contain"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Little yellow sparks beside the hood */}
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className="absolute -right-3 top-1 h-9 w-9 text-gold-bright sm:-right-7 sm:top-3 sm:h-12 sm:w-12"
        >
          <path
            d="M6 24C10 15 15 9 22 4M16 31C23 25 31 21 40 19M18 42C26 40 34 40 42 41"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>

        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 -rotate-6 whitespace-nowrap rounded-full bg-gold px-5 py-2 text-xs font-extrabold uppercase tracking-wide text-ink shadow-card sm:bottom-4 sm:px-8 sm:py-3 sm:text-lg">
          Lost in the drop
        </span>
      </div>

      <Digit />
    </div>
  )
}
