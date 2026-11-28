import SmartImage from '@/components/SmartImage'
import Reveal from '@/components/Reveal'
import Button from '@/components/ui/Button'

// Laptop and up: copy on the left, photo on the right. Smaller: photo on top.
export default function StorySection({ content }) {
  const words = content.headline_accent.split(' ')
  const highlight = words.pop()

  return (
    <section className="sn-section" id="story">
      <Reveal>
        <div className="grid overflow-hidden rounded-2xl border border-border/70 bg-white lg:grid-cols-[2fr_3fr]">
          <div className="order-2 flex flex-col justify-center p-6 md:p-10 lg:order-1">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-ink">
              {content.eyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink 2xl:text-[46px]">
              <span className="block">{content.headline_top}</span>
              <span className="block">
                {words.join(' ')} <span className="text-gold-bright">{highlight}</span>
              </span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink/75 md:text-lg">{content.text}</p>
            <div className="mt-6">
              {content.button_text && (
                <Button href={content.button_link}>{content.button_text}</Button>
              )}
            </div>
          </div>
          <div className="relative order-1 aspect-[2/1] bg-ink lg:order-2 lg:aspect-auto lg:min-h-[470px]">
            <SmartImage
              src={content.image_url}
              alt=""
              highRes
              sizes="(max-width: 1024px) 100vw, 900px"
              className="object-[85%_center] lg:object-right"
            />
            <div className="absolute inset-y-0 left-0 hidden w-1/4 bg-gradient-to-r from-white to-transparent lg:block" />
          </div>
        </div>
      </Reveal>
    </section>
  )
}
