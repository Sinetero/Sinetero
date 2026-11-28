'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Gem,
  Headphones,
  HelpCircle,
  Instagram,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Package,
  Phone,
  Ruler,
  Send,
  ShieldCheck,
  User,
  Zap,
  CreditCard,
  Truck,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { MOBILE_HINT, MOBILE_PATTERN, typedMobile } from '@/lib/contactFields'
import Reveal from '@/components/Reveal'
import { Wave } from '@/components/contact/Art'
import { submitInquiry } from '@/actions/contact'
import { useSite } from '@/components/SiteProvider'
import { siteImage } from '@/lib/assets'

const TOPICS = [
  ['Order', Package],
  ['Sizing', Ruler],
  ['Payment', CreditCard],
  ['Something else', MessageSquare],
]
// The server accepts 3000 characters; the rest is room for the topic label.
const MESSAGE_LIMIT = 2900

const HELP_LINKS = [
  [Package, 'Track your order', 'See where your parcel is', '/profile?tab=orders'],
  [Ruler, 'Size guide', 'Find the right fit', '/size-guide'],
  [Truck, 'Shipping & delivery', 'How your order reaches you', '/policies/shipping'],
  [HelpCircle, 'FAQs', 'Quick answers', '/faq'],
]

const PROMISES = [
  [Zap, 'Easy to Reach', 'Message, email or Instagram'],
  [ShieldCheck, 'Secure & Private', 'Your details are used to help you'],
  [Headphones, 'Dedicated Support', 'Help with orders and sizing'],
  [Gem, 'Customer First', 'Your satisfaction is our priority'],
]

// Short points under the hero buttons.
const HERO_POINTS = [
  [ShieldCheck, 'Easy to Reach', 'Message or email us'],
  [Truck, 'Order Support', 'Help with your order'],
  [Ruler, 'Size Help', 'Find the right fit'],
]

const INPUT =
  'h-11 w-full rounded-xl border border-border bg-cream pl-11 pr-4 text-sm font-medium text-ink transition-all placeholder:font-normal placeholder:text-muted/70 hover:border-ink/25 focus:border-gold-bright focus:bg-white focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const ICON_TILE = 'bg-ink text-gold-bright'

const GOLD_BUTTON =
  'group inline-flex items-center justify-center gap-2.5 rounded-lg bg-gold px-7 py-3.5 text-sm font-bold text-ink transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-light hover:shadow-gold'

// External links open in a new tab, site links use the router.
function SmartLink({ href, children, ...props }) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} prefetch={false} {...props}>
        {children}
      </Link>
    )
  }
  return (
    <a
      href={href}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel="noopener noreferrer"
      {...props}
    >
      {children}
    </a>
  )
}

function Field({ label, optional, icon: Icon, children }) {
  return (
    <label className="block text-sm font-bold text-ink">
      {label}
      {optional && <span className="ml-1 font-medium text-muted">(optional)</span>}
      <span className="relative mt-1.5 block">
        <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        {children}
      </span>
    </label>
  )
}

export default function Contact() {
  const site = useSite()
  const [topic, setTopic] = useState(TOPICS[0][0])
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const submit = (e) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    formData.set('message', `[${topic}] ${message.trim()}`)
    setError('')
    startTransition(async () => {
      try {
        const result = await submitInquiry(formData)
        if (result.success) {
          setSent(true)
          setMessage('')
        } else setError(result.error)
      } catch {
        setError('Something went wrong. Please try again.')
      }
    })
  }

  // Contact details come from the dashboard; anything left empty is not shown.
  const email = site.email && [Mail, 'Email Us', site.email, `mailto:${site.email}`]
  const instagram = site.instagram && [
    Instagram,
    'Follow on Instagram',
    `@${site.instagram}`,
    `https://www.instagram.com/${site.instagram}`,
  ]
  const whatsapp = site.whatsapp && [
    MessageCircle,
    'WhatsApp',
    'Chat with us',
    `https://wa.me/${site.whatsapp}`,
  ]
  const phone = site.phone && [Phone, 'Call us', site.phone, `tel:${site.phoneHref}`]
  const tracking = [Package, 'Track Your Order', 'See your order status', '/profile?tab=orders']
  const cards = [email, instagram, whatsapp || phone || tracking].filter(Boolean)
  // There is no live chat, so this opens WhatsApp, or Instagram until a number is set.
  const chat = whatsapp?.[3] || instagram?.[3] || email?.[3] || '#message'

  const otherWays = [
    whatsapp
      ? [MessageCircle, 'WhatsApp', 'Chat with us instantly', whatsapp[3]]
      : [Package, 'Order Tracking', 'See your parcel status', '/profile?tab=orders'],
    instagram && [Instagram, 'Instagram DM', 'Message us there', instagram[3]],
    email && [Mail, 'Email Support', site.email, email[3]],
  ].filter(Boolean)

  return (
    // The negative margin lets the closing wave sit right on top of the footer.
    <div className="-mb-6 overflow-hidden md:-mb-9">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink">
        {/* Photo: behind the right side on large screens, under the text on phones */}
        <div className="aspect-[1380/1140] w-full [mask-image:linear-gradient(to_bottom,transparent,black_16%)] absolute bottom-0 right-0 lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[62%] lg:[mask-image:linear-gradient(to_right,transparent,black_22%)]">
          <div className="relative h-full w-full">
            <SmartImage
              src={siteImage('home/contact-hero-dark.webp')}
              alt="White SINETERO hoodie on a hanger"
              priority
              highRes
              sizes="(max-width: 1024px) 100vw, 1100px"
              className="animate-hero-zoom object-cover object-top"
            />
          </div>
        </div>

        {/* The bottom space on phones is where the photo sits. */}
        <div className="relative z-10 mx-auto flex max-w-wrap flex-col justify-center px-5 pb-[calc(82.6vw+3rem)] pt-12 md:px-10 lg:min-h-[640px] lg:px-16 lg:pb-32 lg:pt-14 xl:min-h-[700px] xl:px-28">
          <p className="w-fit -skew-x-12 animate-fade-in-up rounded-md border-2 border-gold-bright px-5 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-gold-bright md:text-sm">
            <span className="inline-block skew-x-12">Contact Us</span>
          </p>
          <h1 className="mt-5 animate-fade-in-up font-display text-[42px] font-extrabold leading-[1.06] tracking-tight text-white [animation-delay:90ms] sm:text-6xl lg:text-[66px] 2xl:text-[82px]">
            <span className="block">Let&rsquo;s</span>
            <span className="relative inline-block pr-3 italic text-gold-bright">
              Connect
              <svg
                aria-hidden="true"
                viewBox="0 0 200 18"
                preserveAspectRatio="none"
                className="absolute -bottom-2 right-0 h-2.5 w-1/2 md:-bottom-3 md:h-3"
              >
                <path d="M3 15C55 7 128 3 197 3C140 8 100 11 78 15C115 12 150 11 168 12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-8 max-w-md animate-fade-in-up text-sm leading-relaxed text-white/85 [animation-delay:180ms] md:text-lg">
            Have a question, need help with an order, or just want to say hi? We&rsquo;re here for
            you.
          </p>

          <div className="mt-7 flex animate-fade-in-up flex-wrap gap-3 [animation-delay:270ms] md:gap-5">
            <a
              href="#message"
              className="inline-flex items-center gap-3 rounded-2xl bg-gold px-7 py-3.5 text-sm font-extrabold text-ink transition-colors hover:bg-white md:px-8"
            >
              <Send className="h-5 w-5" />
              Send a Message
            </a>
            <SmartLink
              href={chat}
              className="inline-flex items-center gap-3 rounded-2xl border border-white/40 px-7 py-3.5 text-sm font-extrabold text-white transition-colors hover:border-gold-bright hover:text-gold-bright md:px-8"
            >
              <Headphones className="h-5 w-5" />
              Chat with Support
            </SmartLink>
          </div>

          <ul className="mt-9 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-0 sm:divide-x sm:divide-white/20">
            {HERO_POINTS.map(([Icon, title, text]) => (
              <li key={title} className="flex items-center gap-3 sm:px-6 sm:first:pl-0">
                <Icon className="h-8 w-8 shrink-0 text-gold-bright" strokeWidth={1.7} />
                <span>
                  <span className="block text-sm font-bold text-white">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-sm text-white/70">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Contact cards, overlapping the hero */}
      <section className="sn-section relative z-20 !pt-0">
        <div className="-mt-8 grid gap-3 md:-mt-20 md:grid-cols-3 md:gap-6">
          {cards.map(([Icon, label, value, href], i) => (
            <Reveal key={label} delay={i * 80}>
              <SmartLink
                href={href}
                className="group flex h-full items-center gap-4 rounded-3xl border border-border bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-gold-bright md:p-6"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink transition-colors group-hover:bg-ink group-hover:text-gold-bright">
                  <Icon className="h-7 w-7" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-extrabold text-ink md:text-lg">
                    {label}
                  </span>
                  <span className="mt-0.5 block break-words text-sm text-ink/70">
                    {value}
                  </span>
                </span>
              </SmartLink>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Form and quick answers */}
      <section id="message" className="sn-section scroll-mt-24">
        <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
          <div className="rounded-3xl border border-border bg-white p-5 shadow-card md:p-6">
            {sent ? (
              <div
                role="status"
                className="flex h-full min-h-[340px] animate-fade-in-up flex-col items-center justify-center text-center"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 className="h-11 w-11 text-emerald-600" />
                </span>
                <h2 className="mt-5 font-display text-3xl font-extrabold text-ink">Message sent</h2>
                <p className="mt-2 max-w-xs text-sm text-muted">
                  Thank you for writing to us. We will reply to your email.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 rounded-lg border border-border px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:border-ink"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <div className="flex items-center gap-4">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${ICON_TILE}`}
                  >
                    <Send className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                      Send us a message
                    </h2>
                    <p className="text-sm text-muted">Fields marked * are required.</p>
                  </div>
                </div>

                <fieldset className="mt-4">
                  <legend className="text-sm font-bold text-ink">What is it about?</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {TOPICS.map(([name, Icon]) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={topic === name}
                        onClick={() => setTopic(name)}
                        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-all ${
                          topic === name
                            ? 'border-ink bg-ink text-gold-bright'
                            : 'border-border bg-white text-ink hover:border-ink'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {name}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                  <Field label="First Name *" icon={User}>
                    <input
                      name="first-name"
                      required
                      maxLength={60}
                      autoComplete="given-name"
                      placeholder="Your first name"
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Last Name *" icon={User}>
                    <input
                      name="last-name"
                      required
                      maxLength={60}
                      autoComplete="family-name"
                      placeholder="Your last name"
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Email *" icon={Mail}>
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      placeholder="name@example.com"
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Phone" optional icon={Phone}>
                    <input
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      pattern={MOBILE_PATTERN}
                      title={MOBILE_HINT}
                      onInput={(e) => {
                        e.target.value = typedMobile(e.target.value)
                      }}
                      autoComplete="tel"
                      placeholder="9876543210"
                      className={INPUT}
                    />
                  </Field>
                </div>

                <label className="mt-3 block text-sm font-bold text-ink">
                  Message *
                  <textarea
                    name="message"
                    required
                    rows={3}
                    maxLength={MESSAGE_LIMIT}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      topic === 'Order'
                        ? 'Add your order number and tell us what happened...'
                        : 'How can we help?'
                    }
                    className={`${INPUT} mt-1.5 h-auto resize-y py-2.5 !pl-4`}
                  />
                </label>
                {error && (
                  <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3.5 text-sm text-red-700">
                    {error}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="submit"
                    disabled={pending}
                    className={`${GOLD_BUTTON} w-full !py-3 disabled:translate-y-0 disabled:opacity-60 sm:w-auto`}
                  >
                    {pending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    )}
                    {pending ? 'Sending...' : 'Send Message'}
                  </button>
                  <p className="ml-auto text-xs text-muted">
                    {message.length}/{MESSAGE_LIMIT}
                  </p>
                </div>
              </form>
            )}
          </div>

          <aside className="relative flex flex-col overflow-hidden rounded-3xl bg-ink shadow-card">
            <div className="relative z-10 p-5 md:p-6">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
                Need a <span className="text-gold-bright">quick answer?</span>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                Find answers to common questions, track your order, or get help with sizing and
                delivery.
              </p>
              <ul className="mt-4 space-y-2">
                {HELP_LINKS.map(([Icon, title, text, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={false}
                      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-2.5 transition-all hover:translate-x-1 hover:border-gold-bright hover:bg-white/10"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-bright transition-colors group-hover:bg-gold group-hover:text-ink">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm font-bold text-white md:text-base">
                          {title}
                        </span>
                        <span className="block text-xs text-white/60 md:text-sm">{text}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative mt-auto flex min-h-[130px] items-end justify-end">
              <Wave tone="navy" className="absolute inset-x-0 bottom-0 h-20" />
              <div className="pointer-events-none absolute bottom-2 right-4 h-32 w-32 rounded-full bg-gold/25 blur-3xl" />
              <div className="relative mb-3 mr-6 aspect-[640/770] w-24 animate-floatSlow md:w-28">
                <SmartImage
                  src={siteImage('home/contact-bag.webp')}
                  alt="SINETERO shopping bag"
                  sizes="200px"
                  className="!object-contain"
                />
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Promises */}
      <section className="sn-section">
        <Reveal>
          <div className="grid gap-y-6 rounded-3xl bg-ink p-6 shadow-card sm:grid-cols-2 md:p-8 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
            {PROMISES.map(([Icon, title, text]) => (
              <div key={title} className="flex items-center gap-4 lg:justify-center lg:px-4">
                <Icon className="h-9 w-9 shrink-0 text-gold-bright" strokeWidth={1.6} />
                <div>
                  <h3 className="text-sm font-bold text-white">{title}</h3>
                  <p className="mt-0.5 max-w-[190px] text-sm leading-snug text-white/65">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Other ways + still have questions */}
      <section className="sn-section">
        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
              Other ways to reach us
            </h2>
            <p className="mt-1.5 text-sm text-muted">Choose the option that works best for you.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {otherWays.map(([Icon, title, text, href]) => (
                <SmartLink
                  key={title}
                  href={href}
                  className="group flex flex-col rounded-2xl border border-border bg-white p-5 shadow-card transition-all hover:-translate-y-1 hover:border-gold-bright"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors group-hover:bg-gold group-hover:text-ink ${ICON_TILE}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="mt-4 text-sm font-extrabold text-ink">{title}</span>
                  <span className="mt-1 break-words text-xs text-muted">{text}</span>
                </SmartLink>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120} className="h-full">
            <div className="relative flex h-full min-h-[290px] items-center overflow-hidden rounded-3xl bg-ink p-6 shadow-card md:p-8">
              <div className="relative z-10 max-w-[260px] md:max-w-xs">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-white md:text-3xl">
                  Still have <span className="text-gold-bright">questions?</span>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  We are happy to help you with orders, products, sizing and more.
                </p>
                <SmartLink
                  href={whatsapp ? whatsapp[3] : '#message'}
                  className={`${GOLD_BUTTON} mt-5`}
                >
                  <MessageSquare className="h-4 w-4" />
                  {whatsapp ? 'Chat on WhatsApp' : 'Write to us'}
                </SmartLink>
              </div>
              <div className="pointer-events-none absolute -right-6 top-1/2 h-60 w-60 -translate-y-1/2 rounded-full bg-gold/25 blur-3xl" />
              <div className="absolute bottom-3 right-0 aspect-[640/677] w-36 animate-floatSlow opacity-30 sm:right-5 sm:opacity-100 md:w-52 xl:w-60">
                <SmartImage
                  src={siteImage('home/contact-headset.webp')}
                  alt=""
                  sizes="240px"
                  className="!object-contain"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Wave tone="footer" className="mt-6 h-24 md:h-32" />
    </div>
  )
}
