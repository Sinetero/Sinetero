'use client'

import { Instagram } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { useSite } from '@/components/SiteProvider'
import { useLoopSlider } from '@/lib/useLoopSlider'

// The heading on top and the posts below, sliding by themselves. The posts are
// managed in the dashboard (Instagram Feed).
export default function InstagramStrip({ images, content }) {
  const site = useSite()
  const { copies, pauseProps, trackProps } = useLoopSlider(images.length, {
    interval: 3000,
    always: true,
  })

  if (!site.instagram || !images.length) return null
  const profile = `https://www.instagram.com/${site.instagram}`

  return (
    <section className="sn-section">
      <div className="mb-6 text-center md:mb-9">
        <span className="mx-auto block h-1 w-12 rounded-full bg-gold" />
        <h2 className="mt-3 font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink md:mt-4 md:text-4xl">
          {content.title} <span className="text-gold">@{site.instagram}</span>
        </h2>
        <p className="mt-2 text-base text-muted md:text-lg">
          {content.text}
        </p>
        {content.button_text && (
          <a
            href={profile}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2.5 rounded-lg bg-gold px-6 py-3 text-base font-bold text-ink transition-all hover:-translate-y-0.5 hover:shadow-gold"
          >
            <Instagram className="h-5 w-5" />
            {content.button_text}
          </a>
        )}
      </div>

      <div {...pauseProps}>
        <div
          {...trackProps}
          className="no-scrollbar relative flex snap-x snap-mandatory gap-3 overflow-x-auto md:gap-4"
        >
          {copies.flatMap((copy) =>
            images.map((image) => (
              <a
                key={`${copy}-${image.id}`}
                href={/^https:\/\//.test(image.link_url || '') ? image.link_url : profile}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open on Instagram"
                aria-hidden={copy !== 1 || undefined}
                tabIndex={copy !== 1 ? -1 : undefined}
                className="group relative block aspect-[4/5] shrink-0 basis-[calc((100%-0.75rem)/2)] snap-start overflow-hidden rounded-2xl bg-cream-deep md:aspect-[6/5] md:basis-[calc((100%-2rem)/3)]"
              >
                <SmartImage
                  src={image.image_url}
                  alt=""
                  sizes="(max-width: 768px) 50vw, 540px"
                  className="object-top transition-transform duration-700 group-hover:scale-110"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/55 opacity-0 transition-opacity group-hover:opacity-100">
                  <Instagram className="h-8 w-8 text-white" />
                </span>
              </a>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
