import Link from 'next/link'
import SmartImage from '@/components/SmartImage'
import Reveal from '@/components/Reveal'
import SectionHeading from './SectionHeading'

export default function CategoryGrid({ categories, content }) {
  if (!categories.length) return null

  return (
    <section className="sn-section">
      <SectionHeading title={content.title} href="/shop" linkLabel={content.link_label} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        {categories.map((category, i) => (
          <Reveal key={category.id} delay={i * 60}>
            <Link
              href={`/shop?category=${category.slug || category.id}`}
              prefetch={false}
              className="group relative block aspect-[3/4] overflow-hidden rounded-xl bg-cream-deep shadow-card"
            >
              <SmartImage
                src={category.image_url}
                alt={category.name}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 260px"
                className="transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/75 to-transparent px-3 pb-3.5 pt-14 text-center">
                <h3 className="text-base font-bold text-white md:text-xl">{category.name}</h3>
                <span className="mx-auto mt-1.5 block h-0.5 w-0 rounded-full bg-gold-bright transition-all duration-300 group-hover:w-10" />
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
