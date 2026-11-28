import Link from 'next/link'

export default function SectionHeading({ title, href, linkLabel }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3 md:mb-6 md:items-end md:gap-4">
      <h2 className="min-w-0 font-display text-[clamp(21px,6vw,28px)] font-extrabold leading-tight tracking-tight text-ink md:text-4xl">
        {title}
      </h2>
      {href && linkLabel && (
        <Link
          href={href}
          prefetch={false}
          aria-label={linkLabel}
          className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-gold transition-colors hover:text-gold-dark md:pb-1 md:text-base"
        >
          {/* Phones have room for the short words only. */}
          <span className="sm:hidden">View All</span>
          <span className="hidden sm:inline">{linkLabel}</span>
        </Link>
      )}
    </div>
  )
}
