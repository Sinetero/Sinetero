'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FlaskConical, Loader2, Megaphone, Send, ShoppingBag, Tag, TriangleAlert } from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import { sendCampaignToSubscribers, sendTestCampaign } from '@/actions/admin/subscribers'
import { CAMPAIGN_FIELDS, cleanCampaign } from '@/lib/campaign'
import { useToast } from '@/context/ToastContext'

const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-6'
const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const TEMPLATES = [
  {
    key: 'drop',
    label: 'New Drop',
    icon: ShoppingBag,
    text: {
      subject: 'New drop: fresh styles are live',
      badgeText: 'NEW DROP',
      headline: 'Fresh styles just landed',
      bodyText:
        'Our newest hoodies and streetwear essentials are live on the store. Pick your size before it sells out.',
      ctaText: 'Shop New Drop',
    },
  },
  {
    key: 'offer',
    label: 'Offer',
    icon: Tag,
    text: {
      subject: 'A special offer for you',
      badgeText: 'SPECIAL OFFER',
      headline: 'An offer for our subscribers',
      bodyText: 'Thanks for being with SINETERO. Use the code below at checkout.',
      ctaText: 'Shop Now',
    },
  },
  {
    key: 'news',
    label: 'Announcement',
    icon: Megaphone,
    text: {
      subject: 'News from SINETERO',
      badgeText: 'UPDATE',
      headline: 'Something new from SINETERO',
      bodyText: 'Write your announcement here.',
      ctaText: 'Visit Store',
    },
  },
]

function Field({ name, value, onChange, placeholder, rows, list }) {
  const [label, max] = CAMPAIGN_FIELDS[name]
  const props = {
    value,
    onChange: (e) => onChange(name, e.target.value),
    placeholder,
    maxLength: max,
  }
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-extrabold text-ink">{label}</span>
      {rows ? (
        <textarea {...props} rows={rows} className={`${INPUT} resize-y py-3 leading-relaxed`} />
      ) : (
        <input {...props} list={list} className={`${INPUT} h-12`} />
      )}
    </label>
  )
}

// How the email looks in the reader's inbox.
function Preview({ campaign }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-xs">
      <div className="border-b border-cream-line px-5 py-3">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted">Preview</p>
        <p className="mt-0.5 break-words text-sm font-extrabold text-ink">
          {campaign.subject || 'No subject yet'}
        </p>
      </div>
      <div className="bg-ink px-5 py-7 text-center text-white">
        {campaign.badgeText && (
          <span className="inline-block rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-gold-bright">
            {campaign.badgeText}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/brand/logo-light.png"
          alt="SINETERO"
          className="mx-auto mt-3 h-16 w-auto"
        />
        <p className="mt-5 break-words font-display text-2xl font-extrabold leading-snug">
          {campaign.headline || 'Headline'}
        </p>
        <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-white/70">
          {campaign.bodyText || 'Message'}
        </p>
        {campaign.offerCode && (
          <div className="mt-5 rounded-2xl border border-dashed border-gold-bright p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-white/60">
              Discount code
            </p>
            <p className="mt-2 inline-block break-all rounded-lg bg-gold px-4 py-1.5 text-lg font-black tracking-widest text-ink">
              {campaign.offerCode}
            </p>
          </div>
        )}
        <p className="mt-6">
          <span className="inline-block rounded-lg bg-gold px-7 py-3 text-sm font-extrabold uppercase tracking-wide text-ink">
            {campaign.ctaText || 'Shop Now'}
          </span>
        </p>
        <p className="mt-6 border-t border-white/10 pt-4 text-[11px] text-white/45">
          You are receiving this exclusive update as a SINETERO VIP subscriber.
        </p>
      </div>
    </div>
  )
}

export default function CampaignComposer({ count, emailReady, couponCodes, shopLink }) {
  const { showToast } = useToast()
  const [template, setTemplate] = useState(TEMPLATES[0].key)
  // Each starting point keeps its own edits while you switch between them.
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(
      TEMPLATES.map(({ key, text }) => [
        key,
        {
          ...text,
          offerCode: key === 'offer' ? couponCodes?.[0] || '' : '',
          ctaUrl: shopLink,
        },
      ])
    )
  )
  const [confirming, setConfirming] = useState(false)
  // 'test' or 'all' while an email is going out
  const [sending, setSending] = useState(null)

  const campaign = drafts[template]
  const set = (name, value) =>
    setDrafts((current) => ({ ...current, [template]: { ...current[template], [name]: value } }))

  const code = campaign.offerCode.trim().toUpperCase()
  const unknownCode =
    Boolean(code) &&
    couponCodes !== null &&
    !couponCodes.some((value) => value.toUpperCase() === code)

  const valid = () => {
    const { error } = cleanCampaign(campaign)
    if (error) showToast(error, 'error')
    return !error
  }

  const sendTest = async () => {
    if (!valid()) return
    setSending('test')
    try {
      const result = await sendTestCampaign(campaign)
      if (result.success) showToast(`Test email sent to ${result.email}.`, 'success')
      else showToast(result.error, 'error')
    } catch {
      showToast('Could not send the test email.', 'error')
    }
    setSending(null)
  }

  const sendAll = async () => {
    setConfirming(false)
    setSending('all')
    try {
      const result = await sendCampaignToSubscribers(campaign)
      if (result.success) {
        showToast(
          `Sent to ${result.sentCount}${result.failedCount ? `, ${result.failedCount} failed` : ''}.`,
          'success'
        )
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      // A very long list can outlast the request, so do not ask to send again.
      showToast('No reply from the server. Check your email logs before sending again.', 'error')
    }
    setSending(null)
  }

  const blocked = !emailReady || Boolean(sending)

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className={`${CARD} space-y-4`}>
          <div>
            <p className="mb-2 text-sm font-extrabold text-ink">Start from</p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={template === key}
                  onClick={() => setTemplate(key)}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors ${
                    template === key
                      ? 'border-gold-bright bg-gold text-ink'
                      : 'border-cream-line bg-white text-ink hover:border-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Field name="subject" value={campaign.subject} onChange={set} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="badgeText" value={campaign.badgeText} onChange={set} />
            <Field name="headline" value={campaign.headline} onChange={set} />
          </div>
          <Field name="bodyText" value={campaign.bodyText} onChange={set} rows={5} />
          <div>
            <Field
              name="offerCode"
              value={campaign.offerCode}
              onChange={set}
              placeholder="Leave empty if there is no offer"
              list="coupon-codes"
            />
            <datalist id="coupon-codes">
              {(couponCodes || []).map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
            {unknownCode ? (
              <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-amber-700">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                This is not an active coupon, so customers cannot use it.
              </p>
            ) : (
              couponCodes?.length === 0 && (
                <p className="mt-2 text-sm text-muted">
                  There is no active coupon.{' '}
                  <Link
                    href="/admin/settings/coupons"
                    prefetch={false}
                    className="font-bold text-ink underline"
                  >
                    Add one in Coupons
                  </Link>
                  .
                </p>
              )
            )}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="ctaText" value={campaign.ctaText} onChange={set} />
            <Field
              name="ctaUrl"
              value={campaign.ctaUrl}
              onChange={set}
              placeholder="https://your-website.com/shop"
            />
          </div>
        </div>

        <div className="xl:sticky xl:top-0">
          <Preview campaign={campaign} />
        </div>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
        <p
          role="status"
          className="text-center text-sm font-semibold text-muted sm:mr-auto sm:pl-2 sm:text-left"
        >
          {!emailReady
            ? 'Email sending is not set up yet.'
            : sending === 'all'
              ? 'Sending. Keep this page open.'
              : `Goes to ${count} ${count === 1 ? 'subscriber' : 'subscribers'}.`}
        </p>
        <button
          type="button"
          onClick={sendTest}
          disabled={blocked}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending === 'test' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FlaskConical className="h-4 w-4" />
          )}
          Send Test to Me
        </button>
        <button
          type="button"
          onClick={() => valid() && setConfirming(true)}
          disabled={blocked || !count}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
        >
          {sending === 'all' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Send to All
        </button>
      </div>

      {confirming && (
        <Overlay onClose={() => setConfirming(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="send-title"
            className="w-full max-w-md rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7] text-ink">
              <Send className="h-6 w-6" />
            </span>
            <h2 id="send-title" className="mt-4 font-display text-lg font-extrabold text-ink">
              Send to {count} {count === 1 ? 'subscriber' : 'subscribers'}?
            </h2>
            <p className="mt-2 break-words text-sm text-muted">
              Subject: <strong className="text-ink">{campaign.subject}</strong>. Once sent, it cannot
              be taken back.
            </p>
            {unknownCode && (
              <p className="mt-3 rounded-xl bg-amber-100 p-3 text-sm font-semibold text-amber-800">
                The code {code} is not an active coupon.
              </p>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={sendAll}
                className="h-11 rounded-xl bg-gold text-sm font-extrabold text-ink hover:bg-ink hover:text-white"
              >
                Send Now
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
