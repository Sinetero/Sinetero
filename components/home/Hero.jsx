'use client'

import { useEffect, useState } from 'react'
import { ShieldCheck, Truck, PackageSearch } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Button from '@/components/ui/Button'
import { DEFAULT_HERO_IMAGE } from '@/lib/homeContent'

const INTERVAL_MS = 6000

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
      <Heading className="mt-5 max-w-[5.8em] font-display text-[clamp(30px,9vw,52px)] font-extrabold leading-[1.1] tracking-tight text-white md:max-w-none md:text-6xl md:leading-[1.06] lg:text-[66px] 2xl:text-[82px]">
        <span className="block">{banner.headline_top}</span>
        {banner.headline_accent && (
          <span className="relative inline-block text-gold-bright">
            {banner.headline_accent}
            <Underline />
          </span>
        )}
      </Heading>
      {banner.subtitle && (
        <p className="mt-6 max-w-[58vw] whitespace-pre-line text-[14px] leading-relaxed text-white/85 md:mt-8 md:max-w-md md:text-xl">
          {banner.subtitle}
        </p>
      )}
      {(banner.button_text || banner.secondary_button_text) && (
        <div className="mt-5 flex w-[max(200px,54vw)] max-w-[260px] flex-col gap-3 md:mt-7 md:w-auto md:max-w-none md:flex-row md:flex-wrap md:gap-4">
          {banner.button_text && (
            <Button
              href={banner.button_link}
              arrow
              className="whitespace-nowrap !px-3 !py-3.5 !text-sm md:!px-7 md:!py-4 md:!text-lg"
            >
              {banner.button_text}
            </Button>
          )}
          {banner.secondary_button_text && (
            <Button
              href={banner.secondary_button_link}
              variant="outline"
              arrow={false}
              className="whitespace-nowrap !px-3 !py-3.5 !text-sm md:!px-7 md:!py-4 md:!text-lg"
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

  useEffect(() => {
    if (count < 2) return
    const timer = setInterval(() => setCurrent((i) => (i + 1) % count), INTERVAL_MS)
    return () => clearInterval(timer)
  }, [count])

  const shown = (i) => (i === active ? 'opacity-100' : 'opacity-0')

  return (
    <section className="relative isolate overflow-hidden bg-ink">
      {banners.map((banner, i) => {
        const desktop = banner.desktop_image || DEFAULT_HERO_IMAGE
        const phone = banner.mobile_image || desktop
        return (
          <div key={`${desktop}-${i}`}>
            {/* Phones: the upright photo on the right, faded into the navy */}
            <div
              className={`absolute right-[-11vw] top-0 aspect-[2/3] w-[min(82vw,480px)] overflow-hidden transition-opacity duration-1000 md:hidden ${shown(i)}`}
            >
              <picture>
                <source media="(min-width: 768px)" srcSet={BLANK} />
                <img
                  src={phoneSource(phone)}
                  alt=""
                  fetchPriority={i === 0 ? 'high' : undefined}
                  loading={i === 0 ? undefined : 'lazy'}
                  className="h-full w-full animate-hero-zoom object-cover object-top"
                />
              </picture>
              <span className="absolute inset-0 bg-[linear-gradient(90deg,#0B1727_0%,rgba(11,23,39,0.72)_16%,rgba(11,23,39,0)_44%)]" />
              <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink to-transparent" />
            </div>

            {/* Wider screens */}
            <div
              className={`absolute inset-0 hidden transition-opacity duration-1000 md:block ${shown(i)}`}
            >
              <SmartImage
                src={desktop}
                alt=""
                highRes
                className="animate-hero-zoom object-[55%_top]"
              />
            </div>
          </div>
        )
      })}

      {/* Darkens the text side so the headline stays readable on any photo */}
      <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(11,23,39,0.97)_0%,rgba(11,23,39,0.95)_40%,rgba(11,23,39,0.85)_50%,rgba(11,23,39,0.35)_57%,rgba(11,23,39,0)_66%)] md:block" />

      <div className="relative mx-auto flex max-w-wrap flex-col px-5 pb-6 pt-8 md:min-h-[690px] md:justify-center md:px-10 md:pb-20 md:pt-12 lg:min-h-[750px] lg:px-16 xl:px-28">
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

          <ul className="-mx-2 mt-6 flex animate-fade-in-up justify-between divide-x divide-white/20 [animation-delay:360ms] sm:mx-0 sm:justify-start md:mt-9">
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
