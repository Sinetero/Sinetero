'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Box,
  Check,
  ClipboardList,
  Coins,
  Copy,
  CreditCard,
  Headphones,
  MapPin,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react'
import Logo from '@/components/Logo'
import { useToast } from '@/context/ToastContext'

const PANEL = 'rounded-2xl border border-border bg-cream shadow-soft'
const ICON =
  'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF0C7] text-gold'

// A carrier bag standing at the side of the heading.
function Bag({ dark, className }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute w-24 md:w-32 ${className}`}>
      <svg viewBox="0 0 120 160" className="w-full">
        <path
          d="M34 52C34 4 82 4 82 52M46 46C46 14 92 14 92 46"
          fill="none"
          stroke={dark ? '#4B5563' : '#E8A200'}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M12 52L98 42L108 160H0Z" fill={dark ? '#1B2433' : '#FDB714'} />
        <path d="M98 42L118 52L120 160H108Z" fill={dark ? '#101826' : '#D99700'} />
      </svg>
      <div className="absolute inset-x-0 top-[55%] flex justify-center pr-3">
        <Logo markOnly onDark={dark} className="h-10 md:h-14" />
      </div>
    </div>
  )
}

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-3 py-3 sm:justify-center sm:px-3">
      <span className={ICON}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <dt className="text-sm text-ink/70">{label}</dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  )
}

export default function OrderSuccess({
  title,
  message,
  orderNumber,
  total,
  payment,
  paymentId,
  address,
  contact = { href: '/contact', label: 'Contact Us' },
}) {
  const { showToast } = useToast()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(orderNumber)
      setCopied(true)
      showToast('Order number copied', 'success')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast('Could not copy. Please note the order number down.', 'error')
    }
  }

  return (
    <div data-order-success className="relative isolate w-full py-4 md:py-8">
      {/* Yellow sweeps behind the card */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 700"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 -z-10 h-full w-full text-gold-bright"
      >
        <path d="M890 0C960 70 920 150 860 200C970 160 1000 100 1000 60V0Z" fill="currentColor" opacity="0.35" />
        <path d="M140 420C20 470 0 560 60 700H0V520C20 480 70 440 140 420Z" fill="currentColor" opacity="0.35" />
      </svg>

      <div className="mx-auto max-w-2xl animate-fade-in overflow-hidden rounded-[32px] bg-white shadow-card">
        <div className="relative overflow-hidden bg-ink px-5 pb-16 pt-6 text-center text-white md:pb-20">
          <p className="flex items-center justify-center gap-3 font-display text-xl font-extrabold">
            <Logo markOnly onDark className="h-9" />
            SINETERO
          </p>

          <span aria-hidden="true" className="absolute left-[24%] top-24 h-4 w-1.5 -rotate-45 rounded-full bg-gold-bright" />
          <span aria-hidden="true" className="absolute left-[19%] top-36 h-3 w-1.5 -rotate-[60deg] rounded-full bg-gold" />
          <span aria-hidden="true" className="absolute right-[23%] top-20 h-4 w-1.5 rotate-45 rounded-full bg-gold-bright" />
          <span aria-hidden="true" className="absolute right-[18%] top-32 h-2.5 w-1.5 rotate-12 rounded-full bg-gold" />

          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="mx-auto mt-5 h-24 w-24 drop-shadow-[0_0_18px_rgba(253,183,20,0.55)]"
          >
            <g fill="#FDB714">
              {[0, 30, 60].map((angle) => (
                <rect key={angle} x="14" y="14" width="72" height="72" rx="24" transform={`rotate(${angle} 50 50)`} />
              ))}
            </g>
            <path d="M31 51L45 64L70 38" fill="none" stroke="#0B1727" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <h2 className="relative mt-4 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            <span className="block">{title[0]}</span>
            <span className="block text-gold-bright">{title[1]}</span>
          </h2>
          <p className="relative mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/85 sm:text-base">
            {message}
          </p>

          <Bag className="-left-3 bottom-0 hidden sm:block" />
          <Bag dark className="-right-3 bottom-0 hidden -scale-x-100 sm:block [&>div]:-scale-x-100" />

          {/* Curved yellow edge */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 12"
            preserveAspectRatio="none"
            className="absolute inset-x-0 -bottom-px h-10 w-full md:h-14"
          >
            <path d="M0 1Q50 19 100 1V12H0Z" fill="#fff" />
            <path d="M0 1Q50 19 100 1" fill="none" stroke="#FDB714" strokeWidth="5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>

        <div className="space-y-4 px-4 pb-7 pt-4 sm:px-8">
          <div className={`${PANEL} flex items-center gap-4 p-4`}>
            <span className={ICON}>
              <Box className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink/70">Order Number</p>
              <p className="break-all font-display text-lg font-extrabold text-ink">{orderNumber}</p>
            </div>
            <button
              type="button"
              onClick={copy}
              aria-label="Copy order number"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-ink transition-colors hover:bg-gold"
            >
              {copied ? <Check className="h-5 w-5" strokeWidth={3} /> : <Copy className="h-5 w-5" />}
            </button>
          </div>

          <dl className="grid border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-border">
            <Fact icon={Coins} label="Grand Total">
              <span className="font-display text-xl font-extrabold text-ink">{total}</span>
            </Fact>
            <Fact icon={CreditCard} label="Payment">
              <span className="inline-block rounded-lg bg-[#FFF0C7] px-2.5 py-1 text-xs font-extrabold text-gold-dark">
                {payment}
              </span>
            </Fact>
            <Fact icon={Truck} label="Delivery">
              <span className="inline-block rounded-lg bg-cream-deep px-2.5 py-1 text-xs font-extrabold text-ink">
                Track in My Orders
              </span>
            </Fact>
          </dl>

          {paymentId && (
            <p className="break-all text-center text-xs text-muted">
              Payment ID: <strong className="text-ink">{paymentId}</strong>
            </p>
          )}

          {address && (
            <div className={`${PANEL} flex items-center gap-4 p-4`}>
              <span className={ICON}>
                <MapPin className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-ink">Delivery Address</p>
                <p className="break-words text-sm text-ink/80 sm:text-base">{address}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Link
              href="/profile?tab=orders"
              prefetch={false}
              className="flex items-center justify-center gap-2 rounded-2xl bg-ink py-4 text-sm font-extrabold text-white transition-colors hover:bg-gold hover:text-ink sm:text-base"
            >
              <ClipboardList className="h-5 w-5" />
              My Orders
            </Link>
            <Link
              href="/shop"
              prefetch={false}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gold py-4 text-sm font-extrabold text-ink shadow-gold transition-colors hover:bg-ink hover:text-white sm:text-base"
            >
              <ShoppingBag className="h-5 w-5" />
              Shop Now
            </Link>
          </div>

          <a
            href={contact.href}
            target={contact.href.startsWith('http') ? '_blank' : undefined}
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-3 rounded-2xl border border-gold-bright py-3.5 text-sm font-extrabold text-ink transition-colors hover:bg-[#FFF0C7] sm:text-base"
          >
            <Headphones className="h-5 w-5" />
            {contact.label}
          </a>

          <Link
            href="/"
            prefetch={false}
            className="mx-auto flex w-fit items-center gap-3 pt-1 text-sm font-extrabold text-ink underline underline-offset-4 hover:text-gold sm:text-base"
          >
            <Store className="h-5 w-5" />
            Back to Store
          </Link>
        </div>
      </div>
    </div>
  )
}
