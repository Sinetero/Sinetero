import { PackageSearch, ShieldCheck, Sparkles, Truck } from 'lucide-react'
import Link from 'next/link'
import Header from '@/components/Header'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'
import SmartImage from '@/components/SmartImage'
import { siteImage } from '@/lib/assets'
import AuthForm from './_components/AuthForm'

export const metadata = {
  title: 'Login | SINETERO',
  description: 'Log in to your SINETERO account and continue your streetwear journey.',
}

const PERKS = [
  [Truck, 'Fast Delivery'],
  [ShieldCheck, 'Secure Payments'],
  [PackageSearch, 'Order Tracking'],
]

// Hand-drawn stroke under the last word of the headline.
function Underline() {
  return (
    <svg
      viewBox="0 0 220 26"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute -bottom-3 left-0 h-4 w-full text-gold-bright"
    >
      <path d="M2 23C40 12 70 10 108 12C80 14 44 17 2 23Z" fill="currentColor" />
      <path d="M72 14C128 3 180 6 218 21C176 13 128 11 72 14Z" fill="currentColor" />
    </svg>
  )
}

export default async function LoginPage({ searchParams }) {
  const { redirect, error, reset } = await searchParams
  const initialSuccess =
    reset === 'success'
      ? 'Password reset successful! Please log in with your new password.'
      : undefined

  return (
    <>
      <Header />
      {/* The sign-in area fills one screen; the footer follows below it */}
      <main className="relative flex flex-col items-center overflow-hidden bg-[#F3F5F9] px-3 pb-3 pt-[calc(78px+var(--announcement-h,0px))] md:px-6 md:pb-10 md:pt-[calc(96px+var(--announcement-h,0px))] lg:min-h-[100dvh] lg:justify-center">
        {/* Soft diagonal bands */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_90px,rgba(11,23,39,0.022)_90px_180px)]"
        />

        <div className="relative flex w-full max-w-[560px] flex-col lg:grid lg:min-h-[700px] lg:max-w-[1100px] lg:grid-cols-2 lg:items-stretch">
          {/* Welcome panel, on larger screens. It runs a little way under the form card. */}
          <section className="relative min-h-0 overflow-hidden rounded-t-[32px] bg-ink text-white shadow-card lg:-mr-10 lg:rounded-l-[36px] lg:rounded-tr-none">
            <div className="relative lg:absolute lg:inset-y-0 lg:left-0 lg:right-10">
              <div
                aria-hidden="true"
                className="absolute -right-[28%] bottom-12 aspect-square w-[72%] rounded-full bg-gold lg:-right-[24%] lg:bottom-auto lg:top-[28%] lg:w-[70%]"
              />
              {/* Faint mountains along the bottom */}
              <div
                aria-hidden="true"
                className="absolute bottom-0 left-0 aspect-[1600/727] w-[72%] -scale-x-100 opacity-30"
              >
                <SmartImage src={siteImage('home/about-mountain.webp')} alt="" sizes="480px" />
              </div>
              <div className="absolute bottom-10 right-0 aspect-[1100/1176] w-[50%] lg:bottom-3 lg:h-[58%] lg:w-auto lg:max-w-[68%]">
                <SmartImage
                  src={siteImage('home/login-hoodies.webp')}
                  alt="SINETERO hoodies in white and navy with a shopping bag"
                  priority
                  highRes
                  className="!object-contain object-bottom drop-shadow-[0_18px_18px_rgba(11,23,39,0.35)]"
                />
              </div>

              <div className="relative p-5 pb-14 lg:p-8 xl:px-14 xl:py-10">
              {/* On phones the panel carries the logo, as in the design */}
              <Link
                href="/"
                aria-label="SINETERO home"
                className="mb-3 inline-flex items-center gap-2.5 lg:hidden"
              >
                <Logo onDark markOnly className="h-8" />
                <span className="font-display text-lg font-extrabold">SINETERO</span>
              </Link>

                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold bg-white/[0.04] py-1 pl-1 pr-4 text-xs font-extrabold lg:gap-3 lg:pr-5 lg:text-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/15 text-gold-bright lg:h-9 lg:w-9">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <span>
                      Welcome to <span className="text-gold-bright">SINETERO</span>
                    </span>
                  </span>
                </div>

                <h2 className="mt-3 font-display text-[22px] font-extrabold leading-[1.1] tracking-tight min-[390px]:text-2xl sm:text-3xl lg:mt-4 lg:text-4xl xl:text-5xl">
                  <span className="block">Streetwear for</span>
                  <span className="block text-gold-bright">
                    Every{' '}
                    <span className="relative inline-block">
                      Style
                      <Underline />
                    </span>
                  </span>
                </h2>
                <p className="mt-4 max-w-[52%] text-xs leading-relaxed text-white/80 lg:mt-6 lg:max-w-[320px] lg:text-sm">
                  Login to your account and explore our latest collections, exclusive drops, and
                  more.
                </p>

                <ul className="mt-4 flex flex-col items-start gap-2 lg:mt-5 lg:gap-2.5">
                  {PERKS.map(([Icon, label]) => (
                    <li
                      key={label}
                      className="flex items-center gap-2 rounded-full border border-white/10 bg-[#14243A] py-1 pl-1 pr-4 lg:gap-3 lg:pr-6"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-bright lg:h-10 lg:w-10">
                        <Icon className="h-4 w-4 lg:h-5 lg:w-5" />
                      </span>
                      <span className="text-xs font-extrabold lg:text-sm">{label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <div className="relative z-10 -mt-8 lg:contents">
            <AuthForm redirectTo={redirect} initialError={error} initialSuccess={initialSuccess} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
