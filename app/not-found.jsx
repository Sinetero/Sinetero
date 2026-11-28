import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Hoodie3D from '@/components/Hoodie3D'

export const metadata = {
  title: '404 - Page Not Found | SINETERO',
  description:
    "The page you're looking for doesn't exist or has moved. Explore the latest streetwear collection at SINETERO.",
}

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-[#F8F9FB] px-4 pb-16 pt-[calc(96px+var(--announcement-h,0px))] md:pt-[calc(108px+var(--announcement-h,0px))]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-56 -left-48 h-[420px] w-[420px] rounded-full bg-[#FDF1DC]"
        />

        <div className="relative w-full max-w-3xl text-center">
          <Hoodie3D />

          <h1 className="mt-7 font-display text-[40px] font-extrabold italic leading-tight tracking-tight text-ink sm:text-6xl">
            Page Not <span className="text-gold-bright">Found</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-lg">
            Looks like this piece has been moved or doesn&apos;t exist anymore.{' '}
            <br className="hidden sm:block" />
            Head back to the store to catch our latest drops.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-5">
            <Link
              prefetch={false}
              href="/shop"
              className="inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-xl bg-ink px-8 py-3.5 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:shadow-card sm:w-52"
            >
              <ShoppingBag className="h-5 w-5 text-gold-bright" />
              Explore Shop
            </Link>
            <Link
              prefetch={false}
              href="/"
              className="inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-xl border border-ink/30 bg-white px-8 py-3.5 text-sm font-bold text-ink transition-all hover:-translate-y-0.5 hover:border-ink sm:w-52"
            >
              Back Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
