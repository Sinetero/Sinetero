import Link from 'next/link'

export default function SectionHeading({ title, href, linkLabel }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
      <h2 className="font-display text-[28px] font-extrabold tracking-tight text-ink md:text-4xl">
        {title}
      </h2>
      {href && linkLabel && (
        <Link
          href={href}
          prefetch={false}
          className="group inline-flex shrink-0 items-center gap-1.5 pb-1 text-sm font-bold text-gold transition-colors hover:text-gold-dark md:text-base"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  )
}
