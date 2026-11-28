import Link from 'next/link'
import { Star } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Reveal from '@/components/Reveal'
import SectionHeading from './SectionHeading'

// Only real, admin-approved reviews are shown. No reviews = no section.
export default function Testimonials({ reviews, content }) {
  if (!reviews.length) return null

  return (
    <section className="sn-section">
      <SectionHeading title={content.title} href="/shop" linkLabel={content.link_label} />
      <div className="grid gap-3 md:grid-cols-3 md:gap-4">
        {reviews.map((review, i) => (
          <Reveal key={review.id} delay={i * 90} className="h-full">
            <figure className="flex h-full gap-4 rounded-xl border border-border/70 bg-white p-3 transition-shadow hover:shadow-card">
              <Link
                href={`/shop/${review.slug}`}
                prefetch={false}
                aria-label={`View ${review.product_name}`}
                className="relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-lg bg-cream-deep"
              >
                <SmartImage src={review.image_url} alt={review.product_name} sizes="112px" />
              </Link>
              <div className="flex min-w-0 flex-col justify-center">
                <div className="flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${star < review.rating ? 'fill-gold-bright text-gold-bright' : 'text-border'}`}
                    />
                  ))}
                </div>
                <blockquote className="mt-2 line-clamp-4 text-base leading-relaxed text-ink/80">
                  “{review.text}”
                </blockquote>
                <figcaption className="mt-2 text-base font-extrabold text-ink">
                  {review.name}
                </figcaption>
              </div>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
