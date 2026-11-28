'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  Box,
  ChevronDown,
  Mail,
  MessageCircleQuestion,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  X,
} from 'lucide-react'
import Logo from '@/components/Logo'
import { FAQ_CATEGORIES } from '@/lib/faqCategories'

const ICONS = { products: ShoppingBag, shipping: Truck, orders: Tag, account: ShieldCheck }
const TABS = [['all', 'All Questions'], ...FAQ_CATEGORIES]

const TEXT_BUTTON = 'font-semibold text-ink transition-colors hover:text-gold'

export default function FaqAccordionList({ faqs }) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [openIds, setOpenIds] = useState(() => new Set(faqs[0] ? [faqs[0].id] : []))
  const results = useRef(null)

  const words = query.toLowerCase().trim()
  const shown = faqs.filter(
    (faq) =>
      (category === 'all' || faq.category === category) &&
      (!words || `${faq.question} ${faq.answer}`.toLowerCase().includes(words))
  )

  const toggle = (id) =>
    setOpenIds((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  // The list filters while typing; the button brings the results into view.
  const search = (event) => {
    event.preventDefault()
    results.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-5 md:px-10 md:pt-9">
      {/* Category tabs */}
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:justify-center sm:gap-4">
        {TABS.map(([key, label]) => {
          const Icon = ICONS[key] || Box
          const active = category === key
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(key)}
              className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-xs font-extrabold text-ink shadow-soft transition-colors first:col-span-2 sm:gap-3 sm:px-7 sm:py-3.5 sm:text-sm ${
                active
                  ? 'border-gold-bright bg-[#FFF0C7]'
                  : 'border-border bg-white hover:border-gold-bright'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
              {label}
            </button>
          )
        })}
      </div>

      {/* Search */}
      <form
        role="search"
        onSubmit={search}
        className="mt-5 flex items-center gap-2 rounded-2xl border border-border bg-white p-2 shadow-soft md:mt-7"
      >
        <Search className="ml-2 h-5 w-5 shrink-0 text-ink sm:ml-4" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search questions"
          placeholder="Search questions (e.g., shipping, sizes, coupons)..."
          maxLength={100}
          className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none sm:px-3 sm:text-base"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="rounded-full p-1.5 text-muted hover:bg-cream-deep hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          className="rounded-xl bg-gold px-4 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white sm:px-11 sm:py-3"
        >
          Search
        </button>
      </form>

      <div className="mt-6 grid items-start gap-6 md:mt-9 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-12">
        {/* Help card */}
        <aside className="relative order-2 overflow-hidden rounded-3xl bg-ink p-7 text-white shadow-card lg:sticky lg:top-[calc(96px+var(--announcement-h,0px))] lg:order-1">
          <div aria-hidden="true" className="absolute -right-8 -top-2 opacity-10">
            <Logo onDark markOnly className="h-44" />
          </div>
          <div className="relative">
            <MessageCircleQuestion className="h-16 w-16 text-gold-bright" strokeWidth={1.4} />
            <h2 className="mt-5 font-display text-2xl font-extrabold">Still have a question?</h2>
            <p className="mt-3 leading-relaxed text-white/80">
              Can&apos;t find what you&apos;re looking for? We&apos;re here to help.
            </p>
            <Link
              href="/contact"
              prefetch={false}
              className="mt-6 flex items-center justify-center gap-3 rounded-2xl bg-gold px-5 py-3.5 font-extrabold text-ink transition-colors hover:bg-white"
            >
              <Mail className="h-5 w-5" />
              Contact Support
            </Link>
          </div>
        </aside>

        {/* Questions */}
        <div ref={results} className="order-1 min-w-0 scroll-mt-28 lg:order-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-sm">
            <p role="status" className="text-ink">
              Showing <strong>{shown.length}</strong> of <strong>{faqs.length}</strong> questions
            </p>
            <div className="flex items-center divide-x divide-ink/30">
              <button
                type="button"
                onClick={() => setOpenIds(new Set(shown.map((faq) => faq.id)))}
                className={`${TEXT_BUTTON} pr-4`}
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() => setOpenIds(new Set())}
                className={`${TEXT_BUTTON} pl-4`}
              >
                Collapse All
              </button>
            </div>
          </div>

          {shown.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {shown.map((faq, i) => {
                const open = openIds.has(faq.id)
                return (
                  <li
                    key={faq.id}
                    className={`overflow-hidden rounded-2xl border bg-white shadow-soft transition-colors ${
                      open ? 'border-gold-bright/60' : 'border-border hover:border-gold-bright'
                    }`}
                  >
                    <h3>
                      <button
                        type="button"
                        onClick={() => toggle(faq.id)}
                        aria-expanded={open}
                        aria-controls={`faq-${faq.id}`}
                        className={`flex w-full items-center gap-3 px-3 py-3 text-left sm:gap-5 sm:px-5 ${
                          open ? 'bg-[#FFF3D1]' : ''
                        }`}
                      >
                        <span
                          className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-ink sm:w-14 sm:text-base ${
                            open ? 'bg-gold' : 'bg-[#FFF0C7]'
                          }`}
                        >
                          Q{i + 1}
                        </span>
                        <span className="min-w-0 flex-1 break-words font-display text-sm font-extrabold text-ink sm:text-lg">
                          {faq.question}
                        </span>
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ${
                            open ? 'rotate-180 bg-[#FFE39A]' : 'bg-cream-deep'
                          }`}
                        >
                          <ChevronDown className="h-4 w-4 text-ink" strokeWidth={2.6} />
                        </span>
                      </button>
                    </h3>
                    {open && (
                      <p
                        id={`faq-${faq.id}`}
                        className="animate-fade-in whitespace-pre-line break-words px-4 pb-5 pt-3 text-sm leading-relaxed text-ink/80 sm:pl-24 sm:pr-14 sm:text-base"
                      >
                        {faq.answer}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="mt-4 rounded-3xl border border-dashed border-border bg-white px-5 py-12 text-center">
              <p className="font-display text-xl font-extrabold text-ink">
                {faqs.length === 0 ? 'Questions coming soon' : 'No matching questions'}
              </p>
              <p className="mt-2 text-sm text-muted">
                {faqs.length === 0
                  ? 'Meanwhile, send us your question and we will help.'
                  : 'Try another word or category.'}
              </p>
              {faqs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setCategory('all')
                  }}
                  className="mt-4 rounded-full bg-gold px-6 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
                >
                  Show All Questions
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
