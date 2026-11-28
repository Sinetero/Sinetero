import ShopHeroImage from './ShopHeroImage'

// The big yellow stroke behind the hoodies, shaped like the top half of the S mark.
function Swoosh() {
  return (
    <svg
      viewBox="0 0 300 200"
      aria-hidden="true"
      className="absolute -left-[7%] top-[6%] w-[48%] text-gold-bright"
    >
      <path
        d="M298 3C180 28 8 80 3 138C0 186 92 198 214 178C140 168 82 154 86 122C92 80 186 38 298 3Z"
        fill="currentColor"
      />
    </svg>
  )
}

// `photos` come from the admin's Shop Banner screen.
export default function ShopHeroBanner({ photos }) {
  const images = photos.map((src, i) => ({ src, alt: `SINETERO collection photo ${i + 1}` }))

  return (
    <section className="overflow-hidden bg-ink">
      <div className="mx-auto flex max-w-wrap flex-col md:flex-row md:items-center md:gap-6 md:px-10 lg:px-16 xl:px-28">
        <div className="flex-1 px-5 pt-8 text-center md:px-0 md:py-8 md:text-left">
          <p className="flex animate-fade-in-up items-center justify-center gap-3 text-[11px] font-bold uppercase tracking-[0.34em] text-white/90 md:justify-start md:text-xs">
            <span className="h-0.5 w-10 rounded-full bg-gold-bright" />
            Streetwear Collection
          </p>
          <h1 className="mt-3 animate-fade-in-up font-display text-4xl font-extrabold tracking-tight text-white [animation-delay:90ms] md:text-5xl lg:text-6xl 2xl:text-7xl">
            Shop <span className="text-gold-bright">All</span>
          </h1>
          <p className="mx-auto mt-3 max-w-sm animate-fade-in-up text-sm leading-relaxed text-white/75 [animation-delay:180ms] md:mx-0 md:text-base">
            Hoodies and sweatshirts made for comfort, colour and everyday confidence.
          </p>
        </div>

        {/* The photo is cut off at the bottom, so it sits flush with the banner edge */}
        <div className="relative mt-5 aspect-[1894/816] w-full animate-fade-in-up [animation-delay:150ms] md:mt-6 md:w-[62%] md:max-w-[860px] md:self-end">
          <Swoosh />
          <ShopHeroImage images={images} />
        </div>
      </div>
    </section>
  )
}
