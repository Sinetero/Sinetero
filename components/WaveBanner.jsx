import SmartImage from '@/components/SmartImage'
import { siteImage } from '@/lib/assets'

// Full-width navy page banner: yellow bar beside the heading, a cut-out photo on
// the right standing on a yellow wave. `spark` adds three small strokes by it.
export default function WaveBanner({ eyebrow, title, text, image, spark = false }) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <svg
        aria-hidden="true"
        viewBox="0 0 600 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 right-0 h-full w-3/5 text-gold-bright"
      >
        <path d="M0 240C130 225 200 160 320 150C440 140 500 60 600 70V240Z" fill="currentColor" />
      </svg>

      <div className="relative mx-auto flex min-h-[190px] max-w-wrap items-center px-5 py-8 sm:min-h-[260px] md:px-10 lg:px-16 xl:px-28">
        <div className="relative z-10 max-w-[66%] animate-fade-in-up border-l-4 border-gold pl-4 sm:max-w-[55%] sm:pl-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright sm:text-sm">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            {title}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85 sm:text-lg">{text}</p>
        </div>
        <div className="absolute bottom-0 right-2 aspect-[1100/1172] h-[70%] sm:h-[94%] md:right-14 lg:right-32">
          {spark && (
            <svg
              aria-hidden="true"
              viewBox="0 0 50 50"
              className="absolute -left-6 top-3 hidden w-12 text-gold-bright sm:block"
            >
              <path
                d="M6 40h14M16 18l11 11M40 6l-3 15"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          )}
          <SmartImage
            src={image || siteImage('home/profile-duo.webp')}
            alt=""
            priority
            highRes
            className="animate-floatSlow !object-contain object-bottom drop-shadow-[0_14px_16px_rgba(11,23,39,0.4)]"
          />
        </div>
      </div>
    </section>
  )
}
