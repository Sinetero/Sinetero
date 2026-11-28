import SmartImage from '@/components/SmartImage'
import Reveal from '@/components/Reveal'

export default function FeatureTiles({ tiles }) {
  return (
    <section className="sn-section">
      <div className="grid gap-3 md:grid-cols-3 md:gap-4">
        {tiles.map((tile, i) => (
          <Reveal key={i} delay={i * 90}>
            <article className="group relative h-56 overflow-hidden rounded-xl bg-ink md:h-80">
              <SmartImage
                src={tile.image}
                alt=""
                sizes="(max-width: 768px) 100vw, 520px"
                className="transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-center">
                <h3 className="font-display text-2xl font-extrabold text-white md:text-[28px]">
                  {tile.title}
                </h3>
                <p className="mx-auto mt-1.5 max-w-[270px] text-base text-white/85">{tile.text}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
