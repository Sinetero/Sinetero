'use client'

import Link from 'next/link'
import {
  ChevronRight,
  Facebook,
  Headphones,
  Instagram,
  Layers,
  Mail,
  MessageCircle,
  Phone,
  ShoppingBag,
} from 'lucide-react'
import Logo from '@/components/Logo'
import SmartImage from '@/components/SmartImage'
import { useSite } from '@/components/SiteProvider'
import { FOOTER_IMAGE } from '@/lib/homeContent'

const COLUMNS = [
  {
    title: 'Shop',
    icon: ShoppingBag,
    links: [
      ['Hoodies', '/shop?category=hoodies'],
      ['Sweatshirts', '/shop?category=sweatshirts'],
      ['Jackets', '/shop?category=jackets'],
      ['T-Shirts', '/shop?category=t-shirts'],
      ['Caps', '/shop?category=caps'],
      ['Accessories', '/shop?category=accessories'],
    ],
  },
  {
    title: 'Help',
    icon: Headphones,
    links: [
      ['FAQs', '/faq'],
      ['Shipping & Delivery', '/policies/shipping'],
      ['Size Guide', '/size-guide'],
      ['Track Order', '/profile?tab=orders'],
    ],
  },
  {
    title: 'About',
    icon: Layers,
    links: [
      ['Our Story', '/about'],
      ['Our Values', '/about#values'],
      ['Sustainability', '/about#sustainability'],
      ['Contact Us', '/contact'],
    ],
  },
]

export default function Footer() {
  const site = useSite()
  // Only the channels filled in on the Store Contact page are shown.
  const contacts = [
    site.email && [Mail, 'Write to us', site.email, `mailto:${site.email}`],
    site.phoneHref && [Phone, 'Call us', site.phone, `tel:${site.phoneHref}`],
    site.whatsapp && [MessageCircle, 'WhatsApp', 'Chat with us', `https://wa.me/${site.whatsapp}`],
  ].filter(Boolean)

  const socials = [
    site.instagram && ['Instagram', `https://www.instagram.com/${site.instagram}`, Instagram],
    site.facebook && ['Facebook', `https://www.facebook.com/${site.facebook}`, Facebook],
  ].filter(Boolean)

  return (
    <footer className="relative mt-6 overflow-hidden bg-[#041222] text-white md:mt-9">
      <div className="relative z-10 mx-auto grid max-w-wrap grid-cols-2 gap-x-6 gap-y-10 px-5 pt-12 md:grid-cols-3 md:px-10 lg:grid-cols-[1.5fr_1fr_1.15fr_1fr_1.55fr] lg:gap-x-8 lg:px-16 lg:pt-16 xl:px-24">
        {/* Brand and contact */}
        <div className="col-span-2 md:col-span-3 lg:col-span-1 lg:border-r lg:border-white/10 lg:pr-6">
          <Link href="/" aria-label="SINETERO home" className="inline-flex items-center gap-3">
            <Logo onDark markOnly className="h-14 lg:h-16" />
            <span className="font-display text-3xl font-extrabold leading-none tracking-tight">
              SINETERO
            </span>
          </Link>
          <p className="mt-6 max-w-[280px] border-l-4 border-gold pl-4 leading-relaxed text-white/85">
            {site.tagline}
          </p>

          <ul className="mt-6 space-y-3">
            {contacts.map(([Icon, label, value, href]) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 pr-5 transition-colors hover:border-gold-bright"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold text-ink">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
                      {label}
                    </span>
                    <span className="block break-all text-sm font-extrabold">{value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          {socials.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="mr-1 text-sm font-bold text-white/85">Follow Us</span>
              {socials.map(([label, href, Icon]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 transition-all hover:-translate-y-0.5 hover:border-gold-bright hover:bg-gold hover:text-ink"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          )}
        </div>

        {COLUMNS.map(({ title, icon: Icon, links }) => (
          <nav key={title} aria-label={title}>
            <h3 className="flex items-center gap-3 text-base font-extrabold uppercase tracking-wide">
              <Icon className="h-7 w-7 text-gold-bright" strokeWidth={1.8} />
              {title}
            </h3>
            <span className="ml-10 mt-2 block h-[3px] w-12 rounded-full bg-gold" />
            <ul className="mt-4 divide-y divide-white/[0.07]">
              {links.map(([label, href]) => (
                <li key={label}>
                  <Link
                    href={href}
                    prefetch={false}
                    className="group flex items-center justify-between gap-2 py-3 text-sm font-medium text-white/75 transition-colors hover:text-gold-bright"
                  >
                    {label}
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-1 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        {/* Promo card */}
        <div className="col-span-2 self-start md:col-span-3 lg:col-span-1">
          <div className="relative flex min-h-[230px] items-center overflow-hidden rounded-3xl border border-white/20 bg-ink p-6 shadow-[0_24px_40px_-24px_rgba(253,183,20,0.55)] lg:min-h-[260px]">
            <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[62%]">
              <SmartImage
                src={FOOTER_IMAGE}
                alt=""
                sizes="320px"
                highRes
                className="object-cover object-right-bottom"
              />
            </div>
            <div className="relative z-10">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold-bright">
                New Collection
              </p>
              <p className="mt-3 font-display text-3xl font-extrabold leading-[1.15]">
                <span className="block">Streetwear</span>
                <span className="block text-gold-bright">Essentials</span>
              </p>
              <Link
                href="/shop"
                prefetch={false}
                className="mt-5 inline-flex rounded-full bg-gold px-7 py-3 text-sm font-extrabold text-ink transition-colors hover:bg-white"
              >
                Shop Now
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Oversized brand name */}
      <p
        aria-hidden="true"
        className="pointer-events-none mt-6 select-none whitespace-nowrap pb-2 text-center font-display text-[18vw] font-extrabold leading-[0.85] text-white/[0.06] 2xl:text-[290px]"
      >
        {site.name}
      </p>

      <div className="relative z-10 border-t-2 border-gold bg-[#041222]">
        <div className="mx-auto flex max-w-wrap flex-col items-center justify-between gap-3 px-5 py-5 text-sm text-white/75 sm:flex-row md:px-10 lg:px-16 xl:px-24">
          <p>
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>
          <div className="flex items-center divide-x divide-white/30">
            <Link
              href="/policies/privacy"
              prefetch={false}
              className="pr-5 transition-colors hover:text-gold-bright"
            >
              Privacy Policy
            </Link>
            <Link
              href="/policies/terms"
              prefetch={false}
              className="pl-5 transition-colors hover:text-gold-bright"
            >
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
