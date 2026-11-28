'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import SmartImage from '@/components/SmartImage'

export default function Newsletter({ content }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)

  const subscribe = async (e) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setStatus({ ok: true, text: data.message || data.error })
      setEmail('')
    } catch (err) {
      setStatus({ ok: false, text: err.message || 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sn-section">
      <div className="flex flex-col items-center gap-4 overflow-hidden rounded-2xl bg-[#02192a] px-5 pb-6 text-center lg:min-h-[150px] lg:flex-row lg:gap-8 lg:py-0 lg:pl-0 lg:pr-6 lg:text-left">
        <div className="relative -mx-5 h-[170px] shrink-0 self-stretch sm:h-[210px] lg:mx-0 lg:h-[150px] lg:w-[218px] lg:self-end">
          <SmartImage
            src={content.image}
            alt=""
            sizes="(max-width: 1024px) 100vw, 218px"
            className="object-left-top"
          />
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#02192a] to-transparent lg:hidden" />
        </div>
        <div className="flex-1">
          <h2 className="font-display text-2xl font-extrabold text-white md:text-3xl">
            {content.title}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-white/70 md:text-lg lg:mx-0 lg:max-w-none">
            {content.text}
          </p>
        </div>
        <div className="w-full max-w-md lg:py-5">
          <form onSubmit={subscribe} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="min-w-0 flex-1 rounded-lg border-0 bg-white px-4 py-3 text-base text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-gold-bright"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-6 py-3 text-base font-bold text-ink transition-colors hover:bg-gold-light disabled:opacity-60"
            >
              {content.button_text || 'Subscribe'}
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            </button>
          </form>
          {status && (
            <p
              role="status"
              className={`mt-2 text-sm ${status.ok ? 'text-emerald-300' : 'text-red-300'}`}
            >
              {status.text}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
