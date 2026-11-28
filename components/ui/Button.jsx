import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

const STYLES = {
  gold: 'bg-gold text-ink hover:bg-gold-light hover:shadow-gold',
  outline: 'border border-white/60 text-white hover:border-white hover:bg-white hover:text-ink',
  navy: 'bg-ink text-white hover:bg-navy-soft',
}

export default function Button({ href, children, variant = 'gold', arrow = false, className = '' }) {
  return (
    <Link
      href={href || '/shop'}
      prefetch={false}
      className={`group inline-flex items-center justify-center gap-2.5 rounded-lg px-5 py-3 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 md:px-7 ${STYLES[variant]} ${className}`}
    >
      {children}
      {arrow && (
        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
      )}
    </Link>
  )
}
