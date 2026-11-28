import SmartImage from '@/components/SmartImage'
import Reveal from '@/components/Reveal'
import Button from '@/components/ui/Button'

// Wide campaign banner. `align` picks the side the copy sits on.
export default function PromoBanner({ content, align = 'left' }) {
  const right = align === 'right'

  return (
    <section className="sn-section">
      <Reveal>
        <div className="group relative isolate min-h-[500px] overflow-hidden rounded-2xl bg-ink shadow-card md:min-h-[440px] xl:min-h-[510px]">
          <SmartImage
            src={content.image_url}
            alt=""
            highRes
            sizes="(max-width: 1600px) 100vw, 1560px"
            className={`transition-transform duration-[1200ms] group-hover:scale-105 ${right ? 'object-[29%_top] md:object-[center_15%]' : 'object-[79%_top] md:object-[center_12%]'}`}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent ${
              right
                ? 'md:bg-gradient-to-l md:from-ink md:via-ink/80 md:via-[34%] md:to-[62%]'
                : 'md:bg-gradient-to-r md:from-ink/90 md:via-ink/50 md:via-[34%] md:to-[62%]'
            }`}
          />
          <div
            className={`relative flex min-h-[500px] items-end p-6 md:min-h-[440px] xl:min-h-[510px] md:items-center md:p-12 ${right ? 'md:justify-end' : ''}`}
          >
            <div className="max-w-sm">
              <p className="text-sm font-bold uppercase tracking-[0.3em] text-white/85 md:text-base">
                {content.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white md:text-[54px]">
                <span className="block">{content.headline_top}</span>
                <span className="block text-gold-bright">{content.headline_accent}</span>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/85 md:text-lg">
                {content.text}
              </p>
              {content.button_text && (
                <Button href={content.button_link} className="mt-6">
                  {content.button_text}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
