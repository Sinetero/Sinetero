import SmartImage from '@/components/SmartImage'
import { PAGE_BANNER_IMAGE } from '@/lib/homeContent'

export default function PageHeroBanner({ title, subtitle }) {
  return (
    <section className="relative flex h-[140px] items-center overflow-hidden bg-ink md:h-[200px]">
      <SmartImage src={PAGE_BANNER_IMAGE} alt="" priority className="object-center" />
      <div className="relative mx-auto w-full max-w-wrap px-5 md:px-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-gold-bright">
          {subtitle}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white md:text-5xl">
          {title}
        </h1>
      </div>
    </section>
  )
}
