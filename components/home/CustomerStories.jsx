'use client'

import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { useLoopSlider } from '@/lib/useLoopSlider'

const ARROW =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-bright bg-white text-ink transition-colors hover:bg-gold'

function StoryCard({ item, hidden }) {
  return (
    <figure
      aria-hidden={hidden || undefined}
      className="relative flex shrink-0 basis-full snap-start flex-col overflow-hidden rounded-3xl border border-border bg-white p-5 transition-shadow hover:shadow-card sm:basis-[calc((100%-1rem)/2)] md:basis-[calc((100%-1.25rem)/2)] md:p-8 lg:basis-[calc((100%-2.5rem)/3)]"
    >
      <Quote
        aria-hidden="true"
        className="absolute -right-2 -top-2 h-20 w-20 text-gold-bright/20 md:h-24 md:w-24"
        fill="currentColor"
        strokeWidth={0}
      />
      <div className="flex gap-1" aria-label={`${item.rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= item.rating
                ? 'fill-gold-bright text-gold-bright'
                : 'fill-gray-200 text-gray-200'
            }`}
          />
        ))}
      </div>

      <blockquote className="relative mt-4 flex-1 whitespace-pre-line break-words leading-relaxed text-ink/80">
        “{item.text}”
      </blockquote>

      <figcaption className="mt-5 flex items-center gap-4 border-t border-border pt-4 md:mt-6 md:pt-5">
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold font-display text-lg font-extrabold uppercase text-ink md:h-14 md:w-14 md:text-xl">
          {item.image ? (
            <SmartImage src={item.image} alt={item.name} sizes="56px" />
          ) : (
            item.name.charAt(0)
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display text-lg font-extrabold text-ink">
            {item.name}
          </span>
          {item.place && <span className="block truncate text-base text-muted">{item.place}</span>}
        </span>
      </figcaption>
    </figure>
  )
}

// Testimonials managed in the dashboard, in a swiper that plays by itself and
// never reaches an end. No entries = no section.
export default function CustomerStories({ title, items = [] }) {
  const count = items.length
  const { loop, active, copies, slide, goTo, pauseProps, trackProps } = useLoopSlider(count)

  if (!count) return null

  return (
    <section className="sn-section">
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-10">
        <div className="mx-auto text-center md:mx-0 md:text-left">
          <span className="mx-auto block h-1 w-12 rounded-full bg-gold md:mx-0" />
          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink md:mt-4 md:text-4xl">
            {title}
          </h2>
        </div>

        {loop && (
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => slide(-1)}
              aria-label="Previous testimonial"
              className={ARROW}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => slide(1)}
              aria-label="Next testimonial"
              className={ARROW}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      <div {...pauseProps}>
        <div
          {...trackProps}
          tabIndex={0}
          role="region"
          aria-label={title}
          className="no-scrollbar relative flex snap-x snap-mandatory gap-4 overflow-x-auto md:gap-5"
        >
          {copies.flatMap((copy) =>
            items.map((item, i) => (
              <StoryCard key={`${copy}-${item.name}-${i}`} item={item} hidden={copy !== 1} />
            ))
          )}
        </div>
      </div>

      {loop && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {items.map((item, i) => (
            <button
              key={`${item.name}-${i}`}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show testimonial ${i + 1}`}
              aria-current={active === i ? 'true' : undefined}
              className={`h-2.5 rounded-full transition-all ${
                active === i ? 'w-7 bg-gold-bright' : 'w-2.5 bg-ink/15'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
