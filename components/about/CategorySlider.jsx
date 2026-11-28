'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Backpack, ChevronLeft, ChevronRight, Shirt, Tag } from 'lucide-react'
import Reveal from '@/components/Reveal'
import SmartImage from '@/components/SmartImage'
import { HoodieIcon } from './ValueIcons'

function LineIcon({ className, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

const SWEATSHIRT = 'M9 3 4 5.5 2.5 18l3 .5L7 12v9h10v-9l1.5 6.5 3-.5L20 5.5 15 3'

const SweatshirtIcon = ({ className }) => (
  <LineIcon className={className}>
    <path d={SWEATSHIRT} />
    <path d="M9 3c.5 1.5 1.7 2.2 3 2.2s2.5-.7 3-2.2M7 18h10" />
  </LineIcon>
)

const JacketIcon = ({ className }) => (
  <LineIcon className={className}>
    <path d={SWEATSHIRT} />
    <path d="m9 3 3 5 3-5M12 8v13" />
  </LineIcon>
)

const CapIcon = ({ className }) => (
  <LineIcon className={className}>
    <path d="M3 15a8 8 0 0 1 16 0M3 15h16c2 .3 3.3 1.3 2.5 2.5C18 16.5 15 16.8 12 17H3z" />
    <path d="M11 7V5.5M8.5 15c0-3.5 1-6 2.5-8" />
  </LineIcon>
)

const ICONS = {
  hoodies: HoodieIcon,
  sweatshirts: SweatshirtIcon,
  jackets: JacketIcon,
  't-shirts': Shirt,
  caps: CapIcon,
  accessories: Backpack,
}

const ARROW =
  'flex h-11 w-11 items-center justify-center rounded-full border bg-white text-ink transition-colors enabled:border-gold-bright enabled:hover:bg-gold disabled:cursor-not-allowed disabled:border-border disabled:text-muted'

// "Shop by Category" as a row that scrolls sideways.
export default function CategorySlider({ categories, content }) {
  const row = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  useEffect(() => {
    const track = row.current
    if (!track) return
    const measure = () =>
      setEdges({
        start: track.scrollLeft <= 2,
        end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 2,
      })
    measure()
    track.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      track.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [categories.length])

  const slide = (direction) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.85, behavior: 'smooth' })

  if (!categories.length) return null

  return (
    <section className="sn-section !pt-16 md:!pt-[88px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-[0.3em] text-ink">
            <span className="h-1 w-9 rounded-full bg-gold-bright" />
            {content.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink md:text-5xl">
            {content.title} <span className="text-gold-bright">{content.accent}</span>
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => slide(-1)}
            disabled={edges.start}
            aria-label="Previous categories"
            className={ARROW}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => slide(1)}
            disabled={edges.end}
            aria-label="Next categories"
            className={ARROW}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          {content.button_text && (
            <Link
              href="/shop"
              prefetch={false}
              className="group flex h-12 items-center gap-3 rounded-full border border-gold-bright bg-[#FFF0C7] px-6 text-sm font-bold text-ink transition-colors hover:bg-gold md:ml-3"
            >
              {content.button_text}
            </Link>
          )}
        </div>
      </div>

      <div ref={row} className="no-scrollbar mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto">
        {categories.map((category, i) => {
          const slug = String(category.slug || category.id).toLowerCase()
          const Icon = ICONS[slug] || Tag
          return (
            <Reveal
              key={category.id}
              delay={Math.min(i, 5) * 60}
              className="shrink-0 basis-[62%] snap-start sm:basis-[calc((100%-2rem)/3)] lg:basis-[calc((100%-3rem)/4)] xl:basis-[calc((100%-5rem)/6)]"
            >
              <Link
                href={`/shop?category=${category.slug || category.id}`}
                prefetch={false}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-ink"
              >
                {category.image_url && (
                  <SmartImage
                    src={category.image_url}
                    alt={category.name}
                    sizes="(max-width: 640px) 62vw, (max-width: 1280px) 33vw, 300px"
                    className="object-top transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink via-ink/80 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-3 xl:p-4">
                  <Icon className="h-7 w-7 shrink-0 text-white" />
                  <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-white">
                    {category.name}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-bright text-white transition-colors group-hover:bg-gold group-hover:text-ink">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}
