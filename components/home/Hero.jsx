'use client'

import { useEffect, useRef, useState } from 'react'
import { ShieldCheck, Truck, PackageSearch } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Button from '@/components/ui/Button'
import { DEFAULT_HERO_IMAGE } from '@/lib/homeContent'

const INTERVAL_MS = 6000
// How far a finger must travel sideways to change the banner.
const SWIPE_PX = 45

// Phone photos from ImageKit are asked for at phone size.
const phoneSource = (url) =>
  url.startsWith('https://ik.imagekit.io') && !url.includes('?')
    ? `${url}?tr=w-1024,q-86,f-auto,c-at_max`
    : url
// Stands in on wider screens, so they do not download the phone photo.
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

// Icons of the three points; their words come from the dashboard.
const POINT_ICONS = [Truck, ShieldCheck, PackageSearch]

// Hand-drawn stroke under the highlighted word.
function Underline() {
  return (
    <svg
      viewBox="0 0 370 30"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute -bottom-3 left-0 h-4 w-full text-gold-bright md:-bottom-4 md:h-6"
    >
      <path
        d="M3 24C90 8 230 3 367 12C250 11 120 16 3 24Z"
        fill="currentColor"
        className="md:hidden"
      />
      <path
        d="M2 12C50 4 100 6 150 9C108 9 62 11 2 15Z"
        fill="currentColor"
        className="hidden md:block"
      />
      <path
        d="M196 27C232 12 300 10 368 16C312 16 262 18 214 28Z"
        fill="currentColor"
        className="hidden md:block"
      />
    </svg>
  )
}

// The words and buttons of one banner.
function Words({ banner, first }) {
  const Heading = first ? 'h1' : 'h2'
  return (
    <>
      {banner.eyebrow && (
        <p className="flex items-center gap-4 text-xs font-bold uppercase tracking-[0.45em] text-white md:gap-5 md:text-base">
          <span className="h-0.5 w-8 bg-gold-bright md:w-11" />
          {banner.eyebrow}
        </p>
      )}
      <Heading className="mt-2 font-display text-[clamp(26px,7.6vw,52px)] font-extrabold leading-[1.1] tracking-tight text-white md:mt-5 md:text-6xl md:leading-[1.06] lg:text-[66px] 2xl:text-[82px]">
        <span className="block">{banner.headline_top}</span>
        {banner.headline_accent && (
          <span className="relative inline-block text-gold-bright">
            {banner.headline_accent}
            <Underline />
          </span>
        )}
      </Heading>
      {banner.subtitle && (
        <p className="mt-2.5 max-w-md whitespace-pre-line text-[13px] leading-snug text-white/85 md:leading-relaxed md:mt-8 md:text-xl">
          {banner.subtitle}
        </p>
      )}
      {(banner.button_text || banner.secondary_button_text) && (
        <div className="mt-3.5 flex flex-wrap gap-3 [&>*]:flex-1 md:mt-7 md:gap-4 md:[&>*]:flex-none">
          {banner.button_text && (
            <Button
              href={banner.button_link}
              className="whitespace-nowrap !px-3 !py-3 !text-sm md:!px-7 md:!py-4 md:!text-lg"
            >
              {banner.button_text}
            </Button>
          )}
          {banner.secondary_button_text && (
            <Button
              href={banner.secondary_button_link}
              variant="outline"
              arrow={false}
              className="whitespace-nowrap !px-3 !py-3 !text-sm md:!px-7 md:!py-4 md:!text-lg"
            >
              {banner.secondary_button_text}
            </Button>
          )}
        </div>
      )}
    </>
  )
}

export default function Hero({ banners, points = [] }) {
  const [current, setCurrent] = useState(0)
  const count = banners.length
  const active = Math.min(current, count - 1)
  const [held, setHeld] = useState(false)
  const start = useRef(null)

  // The wait starts again after every change, and stops while a finger is down.
  useEffect(() => {
    if (count < 2 || held) return
    const timer = setTimeout(() => setCurrent((i) => (i + 1) % count), INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [count, current, held])

  const release = () => {
    setHeld(false)
    start.current = null
  }
  const swipe =
    count > 1
      ? {
          onTouchStart: (event) => {
            const [finger] = event.touches
            // Two fingers are a zoom, not a swipe.
            start.current =
              event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null
            setHeld(true)
          },
          onTouchEnd: (event) => {
            const from = start.current
            release()
            if (!from) return
            const [finger] = event.changedTouches
            const across = finger.clientX - from.x
            const down = finger.clientY - from.y
            // Only a clearly sideways stroke counts; up and down scrolls the page.
            if (Math.abs(across) > SWIPE_PX && Math.abs(across) > Math.abs(down) * 1.2) {
              setCurrent((active + (across < 0 ? 1 : -1) + count) % count)
            }
          },
          onTouchCancel: release,
        }
      : {}

  const shown = (i) => (i === active ? 'opacity-100' : 'opacity-0')

  // On phones the banner is one screen tall (under the header).
  return (
    <section
      {...swipe}
      className="relative isolate flex min-h-[calc(100svh-66px-var(--announcement-h,0px))] touch-pan-y touch-pinch-zoom select-none flex-col overflow-hidden bg-ink md:block md:min-h-0 md:select-auto"
    >
      {/* Phones: the photo on top, its lower edge fading into the navy */}
      <div className="relative mx-auto min-h-[220px] w-full max-w-[520px] flex-1 overflow-hidden md:hidden">
        {banners.map((banner, i) => {
          const phone = banner.mobile_image || banner.desktop_image || DEFAULT_HERO_IMAGE
          return (
            <div
              key={`${phone}-${i}`}
              className={`absolute inset-0 transition-opacity duration-1000 ${shown(i)}`}
            >
              <picture>
                <source media="(min-width: 768px)" srcSet={BLANK} />
                <img
                  src={phoneSource(phone)}
                  alt=""
                  draggable={false}
                  fetchPriority={i === 0 ? 'high' : undefined}
                  loading={i === 0 ? undefined : 'lazy'}
                  className="h-full w-full animate-hero-zoom object-cover object-top"
                />
              </picture>
            </div>
          )
        })}
        {/* A soft mist where the photo meets the words: a light blur, then navy */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/4 backdrop-blur-[5px] [mask-image:linear-gradient(to_top,black_25%,transparent)]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-[36%] bg-[linear-gradient(to_top,#0B1727_5%,rgba(11,23,39,0.9)_22%,rgba(11,23,39,0.58)_46%,rgba(11,23,39,0.22)_72%,rgba(11,23,39,0)_100%)]"
        />
      </div>

      {/* Wider screens: the photo behind the words */}
      {banners.map((banner, i) => {
        const desktop = banner.desktop_image || DEFAULT_HERO_IMAGE
        return (
          <div
            key={`${desktop}-${i}`}
            className={`absolute inset-0 hidden transition-opacity duration-1000 md:block ${shown(i)}`}
          >
            <SmartImage
              src={desktop}
              alt=""
              highRes
              className="animate-hero-zoom object-[55%_top]"
            />
          </div>
        )
      })}

      {/* Darkens the text side so the headline stays readable on any photo */}
      <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(11,23,39,0.97)_0%,rgba(11,23,39,0.95)_40%,rgba(11,23,39,0.85)_50%,rgba(11,23,39,0.35)_57%,rgba(11,23,39,0)_66%)] md:block" />

      <div className="relative mx-auto -mt-10 flex w-full max-w-wrap flex-col px-5 pb-4 md:mt-0 md:min-h-[690px] md:justify-center md:px-10 md:pb-20 md:pt-12 lg:min-h-[750px] lg:px-16 xl:px-28">
        <div className="max-w-[600px] lg:max-w-[520px] 2xl:max-w-[640px]">
          {/* All sets of words share one spot, so the height never jumps. */}
          <div className="grid">
            {banners.map((banner, i) => (
              <div
                key={i}
                aria-hidden={i !== active || undefined}
                className={`min-w-0 [grid-area:1/1] ${
                  i === active ? 'animate-fade-in-up' : 'invisible'
                }`}
              >
                <Words banner={banner} first={i === 0} />
              </div>
            ))}
          </div>

          <ul className="-mx-2 mt-4 flex animate-fade-in-up justify-between divide-x divide-white/20 [animation-delay:360ms] sm:mx-0 sm:justify-start md:mt-9">
            {points.map(({ title, detail }, i) => {
              const Icon = POINT_ICONS[i]
              return title || detail ? (
                <li
                  key={i}
                  className="flex flex-auto items-center justify-center gap-1.5 px-1 first:pl-0 last:pr-0 sm:flex-none sm:gap-3 sm:px-5"
                >
                  <Icon
                    className="h-5 w-5 shrink-0 text-gold-bright sm:h-8 sm:w-8"
                    strokeWidth={1.7}
                  />
                  <span className="whitespace-nowrap">
                    <span className="block text-[clamp(9px,2.75vw,12px)] font-bold leading-tight text-white sm:text-base">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-[clamp(9px,2.75vw,12px)] leading-tight text-white/70 sm:text-sm">
                      {detail}
                    </span>
                  </span>
                </li>
              ) : null
            })}
          </ul>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute right-5 top-4 flex gap-2 md:bottom-16 md:right-10 md:top-auto">
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show banner ${i + 1}`}
              onClick={() => setCurrent(i)}
              className={`h-1.5 rounded-full transition-all ${i === active ? 'w-8 bg-gold-bright' : 'w-3 bg-white/50'}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
