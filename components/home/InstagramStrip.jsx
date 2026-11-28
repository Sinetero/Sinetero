'use client'

import { Instagram } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { useSite } from '@/components/SiteProvider'
import { useMarquee } from '@/lib/useMarquee'

// Enough cards to be wider than any screen.
const MINIMUM_CARDS = 8

// The heading on top and the posts below, gliding by themselves. The posts are
// managed in the dashboard (Instagram Feed).
export default function InstagramStrip({ images, content }) {
  const site = useSite()
  const { track, rowProps } = useMarquee()

  if (!site.instagram || !images.length) return null
  const profile = `https://www.instagram.com/${site.instagram}`

  // A short list is repeated, then the whole set is shown twice for the loop.
  const set = Array.from(
    { length: Math.ceil(MINIMUM_CARDS / images.length) },
    () => images
  ).flat()
  const posts = [...set, ...set]

  return (
    <section className="sn-section">
      <div className="mb-6 text-center md:mb-9">
        <span className="mx-auto block h-1 w-12 rounded-full bg-gold" />
        <h2 className="mt-3 font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink md:mt-4 md:text-4xl">
          {content.title} <span className="text-gold">@{site.instagram}</span>
        </h2>
        <p className="mt-2 text-base text-muted md:text-lg">{content.text}</p>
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

      <div {...rowProps} className="touch-pan-y select-none overflow-clip">
        <div ref={track} className="relative flex w-max will-change-transform">
          {posts.map((image, i) => {
            // Only the first appearance of each post is read out and tabbed to.
            const repeat = i >= images.length
            return (
              <a
                key={`${image.id}-${i}`}
                href={/^https:\/\//.test(image.link_url || '') ? image.link_url : profile}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                aria-label="Open on Instagram"
                aria-hidden={repeat || undefined}
                tabIndex={repeat ? -1 : undefined}
                className="group relative mr-3 block aspect-[4/5] w-[46vw] max-w-[260px] shrink-0 overflow-hidden rounded-2xl bg-cream-deep md:mr-4 md:aspect-[6/5] md:w-[320px] md:max-w-none xl:w-[380px]"
              >
                <SmartImage
                  src={image.image_url}
                  alt=""
                  sizes="(max-width: 768px) 50vw, 400px"
                  className="pointer-events-none object-top transition-transform duration-700 group-hover:scale-110"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/55 opacity-0 transition-opacity group-hover:opacity-100">
                  <Instagram className="h-8 w-8 text-white" />
                </span>
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}
