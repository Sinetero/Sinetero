import Link from 'next/link'
import { ChevronRight, FileText, Mail, ShieldCheck, Truck } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SmartImage from '@/components/SmartImage'
import { siteImage } from '@/lib/assets'
import { getStoreContact } from '@/lib/storeContactServer'

const POLICIES = [
  [Truck, 'Shipping & Delivery', '/policies/shipping'],
  [ShieldCheck, 'Privacy Policy', '/policies/privacy'],
  [FileText, 'Terms & Conditions', '/policies/terms'],
]

// Shared layout of the policy pages. `highlights` are optional key facts shown
// under the heading, as [Icon, value, label].
export default async function PolicyPage({
  title,
  intro = 'The details, written simply.',
  sections,
  highlights = [],
  image = 'home/settings-shield.webp',
  ratio = 'aspect-[700/841]',
}) {
  const site = await getStoreContact()
  // The last word of the title is picked out in yellow.
  const words = title.split(' ')
  const accent = words.pop()

  return (
    <div className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />

      <main className="pb-16">
        <section className="sn-section">
          <div className="relative flex min-h-[170px] items-center overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-card sm:min-h-[230px] sm:p-10 lg:px-14">
            <div
              aria-hidden="true"
              className="absolute -bottom-20 -right-12 h-40 w-40 rounded-full bg-gold sm:-bottom-44 sm:-right-10 sm:h-96 sm:w-96"
            />
            <div
              aria-hidden="true"
              className={`absolute bottom-3 right-3 h-[55%] sm:right-14 sm:h-[86%] ${ratio}`}
            >
              <SmartImage
                src={siteImage(image)}
                alt=""
                priority
                highRes
                className="!object-contain object-bottom drop-shadow-[0_14px_16px_rgba(11,23,39,0.35)]"
              />
            </div>
            <div className="relative z-10 max-w-[70%] sm:max-w-[60%]">
              <p className="flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.3em] text-white/80 sm:text-xs">
                <span className="h-1 w-9 rounded-full bg-gold-bright" />
                Policies
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                {words.join(' ')} <span className="text-gold-bright">{accent}</span>
              </h1>
              <p className="mt-3 max-w-md text-xs leading-relaxed text-white/80 sm:text-base">
                {intro}
              </p>
            </div>
          </div>

          {highlights.length > 0 && (
            <dl className="mt-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
              {highlights.map(([Icon, value, label]) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3.5 shadow-soft sm:gap-4 sm:p-5"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-gold sm:h-14 sm:w-14 sm:rounded-2xl">
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <dt className="font-display text-lg font-extrabold leading-tight text-ink sm:text-2xl">
                      {value}
                    </dt>
                    <dd className="mt-0.5 text-[11px] font-semibold leading-tight text-muted sm:text-sm">
                      {label}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className="sn-section grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
          {/* Other policies and a way to ask */}
          <aside className="order-2 space-y-4 lg:sticky lg:top-[calc(96px+var(--announcement-h,0px))] lg:order-1">
            <nav
              aria-label="Policies"
              className="rounded-3xl border border-border bg-white p-3 shadow-soft"
            >
              {POLICIES.map(([Icon, label, href]) => {
                const active = label === title
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-ink transition-colors ${
                      active ? 'bg-gold shadow-gold' : 'hover:bg-cream-deep'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  </Link>
                )
              })}
            </nav>

            <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-card">
              <div
                aria-hidden="true"
                className="absolute -bottom-12 -right-10 h-32 w-32 rounded-full bg-gold"
              />
              <div className="relative">
                <h2 className="font-display text-xl font-extrabold">Still have a question?</h2>
                <p className="mt-2 text-sm text-white/75">We are happy to help.</p>
                {site.email && (
                  <a
                    href={`mailto:${site.email}`}
                    className="mt-3 flex items-center gap-2 break-all text-sm font-bold text-gold-bright hover:underline"
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    {site.email}
                  </a>
                )}
                <Link
                  href="/contact"
                  prefetch={false}
                  className="mt-4 inline-flex rounded-full bg-gold px-6 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-white"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </aside>

          <ol className="order-1 space-y-3 lg:order-2 lg:space-y-4">
            {sections.map(([heading, body], i) => (
              <li
                key={heading}
                className="flex gap-4 rounded-3xl border border-border bg-white p-5 shadow-soft transition-colors hover:border-gold-bright sm:gap-6 sm:p-7"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink font-display text-base font-extrabold text-gold-bright sm:h-14 sm:w-14 sm:text-lg">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold text-ink sm:text-2xl">
                    {heading}
                  </h2>
                  <p className="mt-2 leading-relaxed text-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <Footer />
    </div>
  )
}
