'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Loader2,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Trash2,
  Truck,
  Wand2,
  Zap,
} from 'lucide-react'
import Dropdown from '@/components/admin/Dropdown'
import { DEFAULT_COUPON_TICKER, DEFAULT_TICKER_ITEMS } from '@/lib/announcements'
import { saveAnnouncementsConfig } from '@/actions/admin/announcements'
import { LIVE_TOKENS, fillLiveText } from '@/lib/liveText'

const ICONS = [
  ['truck', Truck, 'Truck'],
  ['zap', Zap, 'Lightning'],
  ['flame', Flame, 'Flame'],
  ['sparkles', Sparkles, 'Sparkles'],
  ['tag', Tag, 'Tag'],
  ['shield', ShieldCheck, 'Shield'],
  ['megaphone', Megaphone, 'Megaphone'],
  ['star', Star, 'Star'],
]
const ICON_MAP = Object.fromEntries(ICONS.map(([value, Icon]) => [value, Icon]))

// value, name, label background, label text, icon colour (the same as the store bar)
const THEMES = [
  ['cyan', 'Blue', 'bg-[#2F66AD]', 'text-[#0B1727]', 'text-[#2F66AD]'],
  ['pink', 'Yellow', 'bg-[#FDB714]', 'text-ink', 'text-[#9A6400]'],
  ['orange', 'Orange', 'bg-[#EE9209]', 'text-[#0B1727]', 'text-[#EE9209]'],
  ['soft-pink', 'Light Yellow', 'bg-[#FFF0C7]', 'text-[#9A6400]', 'text-[#2F66AD]'],
  ['white', 'White', 'bg-white', 'text-[#0B1727]', 'text-[#9A6400]'],
  ['cyan-subtle', 'Light Blue', 'bg-[#2F66AD]/20', 'text-[#2F66AD]', 'text-[#2F66AD]'],
]
const themeOf = (value) => THEMES.find(([key]) => key === value) || THEMES[0]

const INPUT =
  'h-11 w-full rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const LABEL = 'mb-2 block text-sm font-extrabold text-ink'
const ICON_BUTTON =
  'flex h-9 w-9 items-center justify-center rounded-xl border border-cream-line bg-white text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-35'

function Switch({ checked, onChange, label, dark }) {
  return (
    <label
      className={`relative inline-flex cursor-pointer items-center gap-3 text-sm font-bold ${
        dark ? 'text-white' : 'text-ink'
      }`}
    >
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/40 ${
          checked ? 'bg-gold' : dark ? 'bg-white/25' : 'bg-ink/20'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full transition-all ${
            checked ? 'left-6 bg-ink' : 'left-1 bg-white'
          }`}
        />
      </span>
      {label}
    </label>
  )
}

// One message as it looks in the bar at the top of the store.
function BarItem({ item }) {
  const [, , badgeBg, badgeText, iconColor] = themeOf(item.badge_theme)
  const Icon = ICON_MAP[item.icon] || Sparkles
  return (
    <span className="flex shrink-0 items-center gap-2">
      {item.badge && (
        <span
          className={`rounded-sm px-2 py-1 text-[9px] font-black uppercase leading-none tracking-wider ${badgeBg} ${badgeText}`}
        >
          {item.badge}
        </span>
      )}
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} />
      <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-white">
        {item.text}
      </span>
    </span>
  )
}

// Buttons that add a figure which updates by itself.
function LiveWords({ text, values, onChange }) {
  const shown = fillLiveText(text, values)
  return (
    <div>
      <p className="text-xs text-muted">Add a figure that updates by itself:</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {LIVE_TOKENS.filter(([name]) => values[name]).map(([name, label]) => (
          <button
            key={name}
            type="button"
            onClick={() => onChange({ text: `${text} {${name}}`.trim().slice(0, 160) })}
            className="rounded-full border border-cream-line bg-white px-3 py-1 text-xs font-bold text-ink hover:border-gold-bright"
          >
            {label}: {values[name]}
          </button>
        ))}
      </div>
      {shown !== text && (
        <p className="mt-2 break-words text-xs font-semibold text-ink">Customers see: {shown}</p>
      )}
    </div>
  )
}

// Label, colour, icon and message of one entry.
function MessageFields({ item, onChange, placeholder, values }) {
  return (
    <div className="space-y-4">
      <label className="block">
        <span className={LABEL}>Message</span>
        <input
          type="text"
          value={item.text || ''}
          onChange={(e) => onChange({ text: e.target.value })}
          maxLength={160}
          placeholder={placeholder}
          className={INPUT}
        />
      </label>
      <LiveWords text={item.text || ''} values={values} onChange={onChange} />
      <label className="block">
        <span className={LABEL}>Small label (optional)</span>
        <input
          type="text"
          value={item.badge || ''}
          onChange={(e) => onChange({ badge: e.target.value })}
          maxLength={30}
          placeholder="e.g. FREE DELIVERY"
          className={INPUT}
        />
      </label>
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <fieldset>
          <legend className={LABEL}>Colour</legend>
          <div className="flex flex-wrap gap-2">
            {THEMES.map(([value, name, badgeBg]) => {
              const active = themeOf(item.badge_theme)[0] === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onChange({ badge_theme: value })}
                  aria-label={name}
                  aria-pressed={active}
                  title={name}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 bg-white p-0.5 ${
                    active ? 'border-ink' : 'border-cream-line'
                  }`}
                >
                  <span className={`h-full w-full rounded-full border border-black/10 ${badgeBg}`} />
                </button>
              )
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend className={LABEL}>Icon</legend>
          <div className="flex flex-wrap gap-2">
            {ICONS.map(([value, Icon, name]) => (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ icon: value })}
                aria-label={name}
                aria-pressed={item.icon === value}
                title={name}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  item.icon === value
                    ? 'border-gold-bright bg-gold text-ink'
                    : 'border-cream-line bg-white text-ink hover:border-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  )
}

export function AnnouncementForm({ initialConfig, availableCoupons = [], liveValues = {} }) {
  const [isEnabled, setIsEnabled] = useState(initialConfig.is_enabled)
  const [coupon, setCoupon] = useState(() => initialConfig.coupon_item || DEFAULT_COUPON_TICKER)
  const [items, setItems] = useState(() => {
    const raw = initialConfig.items?.length ? initialConfig.items : DEFAULT_TICKER_ITEMS
    return raw.filter((item) => item.id !== 'code')
  })
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState(null)
  const [saving, startSaving] = useTransition()

  const touch = () => {
    setChanged(true)
    setMessage(null)
  }

  const updateCoupon = (change) => {
    touch()
    setCoupon((current) => ({ ...current, ...change }))
  }

  const updateItem = (index, change) => {
    touch()
    setItems((current) => current.map((item, i) => (i === index ? { ...item, ...change } : item)))
  }

  const addItem = () => {
    touch()
    setItems((current) => [
      {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        badge: '',
        badge_theme: 'pink',
        icon: 'sparkles',
        text: '',
        is_active: true,
      },
      ...current,
    ])
  }

  const removeItem = (index) => {
    touch()
    setItems((current) => current.filter((_, i) => i !== index))
  }

  const move = (from, step) => {
    touch()
    setItems((current) => {
      const next = [...current]
      const [item] = next.splice(from, 1)
      next.splice(from + step, 0, item)
      return next
    })
  }

  const reset = () => {
    if (!window.confirm('Put back the original messages? Save afterwards to keep them.')) return
    touch()
    setItems(DEFAULT_TICKER_ITEMS.filter((item) => item.id !== 'code'))
    setCoupon(DEFAULT_COUPON_TICKER)
  }

  // Fills the coupon message from a coupon made in Manage Coupons.
  const chooseCoupon = (code) => {
    const found = availableCoupons.find((c) => c.code.toUpperCase() === code.toUpperCase())
    if (!found) return updateCoupon({ coupon_code: code })
    const off = found.type === 'percentage' ? `${found.value}% OFF` : `₹${found.value} OFF`
    const minimum = found.min_purchase > 0 ? ` ON ORDERS ABOVE ₹${found.min_purchase}` : ''
    updateCoupon({
      coupon_code: found.code,
      badge: `CODE: ${found.code}`,
      text: `GET ${off}${minimum} • USE CODE ${found.code} AT CHECKOUT`,
    })
  }

  const save = (event) => {
    event.preventDefault()
    const filled = items.filter((item) => item.text?.trim())

    if (isEnabled && filled.length === 0 && !coupon.is_enabled) {
      setMessage({ ok: false, text: 'Add at least one message, or show the coupon.' })
      return
    }

    setMessage(null)
    startSaving(async () => {
      try {
        const result = await saveAnnouncementsConfig({
          is_enabled: isEnabled,
          items: filled.map((item) => ({
            ...item,
            text: item.text.trim(),
            badge: item.badge?.trim() || '',
          })),
          coupon_item: {
            ...coupon,
            badge: coupon.badge?.trim() || DEFAULT_COUPON_TICKER.badge,
            text: coupon.text?.trim() || DEFAULT_COUPON_TICKER.text,
          },
        })
        if (!result.success) {
          setMessage({ ok: false, text: result.error })
          return
        }
        setItems(filled)
        setChanged(false)
        setMessage({ ok: true, text: 'Saved. The store bar is updated.' })
      } catch {
        setMessage({ ok: false, text: 'Could not save the announcements. Please try again.' })
      }
    })
  }

  // The bar shows the coupon as the third message, like the store does.
  const preview = items.filter((item) => item.is_active && item.text?.trim())
  if (coupon.is_enabled && coupon.text?.trim()) {
    preview.splice(Math.min(2, preview.length), 0, { ...coupon, id: 'coupon-preview' })
  }
  const live = isEnabled && preview.length > 0

  return (
    <form onSubmit={save} className="space-y-4">
      {/* Switch and preview */}
      <section className="overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
              Bar at the top of the store
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold">
              {live ? `${preview.length} ${preview.length === 1 ? 'message' : 'messages'}` : 'Off'}
            </p>
          </div>
          <Switch
            dark
            checked={isEnabled}
            onChange={(value) => {
              touch()
              setIsEnabled(value)
            }}
            label={isEnabled ? 'Bar is on' : 'Bar is off'}
          />
        </div>

        <p className="mt-5 text-xs font-bold text-white/60">Preview</p>
        <div className="no-scrollbar mt-2 flex h-11 items-center gap-6 overflow-x-auto rounded-xl border border-white/15 bg-black/30 px-4">
          {live ? (
            preview.map((item, i) => (
              <span key={`${item.id}-${i}`} className="flex shrink-0 items-center gap-6">
                <BarItem
                  item={{
                    ...item,
                    text: fillLiveText(item.text, liveValues),
                    badge: fillLiveText(item.badge, liveValues),
                  }}
                />
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold" />
              </span>
            ))
          ) : (
            <span className="mx-auto text-xs text-white/60">The bar is hidden on the store.</span>
          )}
        </div>
      </section>

      <fieldset disabled={saving} className="space-y-4">
        {/* Coupon */}
        <section className="rounded-3xl border border-cream-line bg-panel p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-line pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold text-ink">
                <Ticket className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink">Coupon Message</h2>
                <p className="text-xs text-muted">One highlighted offer inside the bar.</p>
              </div>
            </div>
            <Switch
              checked={Boolean(coupon.is_enabled)}
              onChange={(value) => updateCoupon({ is_enabled: value })}
              label={coupon.is_enabled ? 'Shown' : 'Hidden'}
            />
          </div>

          <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            <div className="rounded-2xl border border-cream-line bg-cream p-4">
              <div>
                <span className={LABEL}>Pick a coupon</span>
                <Dropdown
                  label="Pick a coupon"
                  value={coupon.coupon_code || ''}
                  onChange={chooseCoupon}
                  options={[
                    { value: '', label: 'Choose a coupon' },
                    ...availableCoupons.map((c) => {
                      const off = c.type === 'percentage' ? `${c.value}% off` : `₹${c.value} off`
                      return { value: c.code, label: `${c.code} (${off}${c.is_active ? '' : ', inactive'})` }
                    }),
                    { value: 'CUSTOM', label: 'Type my own' },
                  ]}
                />
              </div>
              {availableCoupons.length === 0 && (
                <p className="mt-3 text-xs font-semibold text-[#9A6400]">
                  No coupons yet. Create one in Manage Coupons first.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => chooseCoupon(coupon.coupon_code || availableCoupons[0]?.code || '')}
                  disabled={availableCoupons.length === 0}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-40"
                >
                  <Wand2 className="h-4 w-4" />
                  Write Message For Me
                </button>
                <Link
                  href="/admin/settings/coupons"
                  target="_blank"
                  prefetch={false}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink hover:border-ink"
                >
                  <ExternalLink className="h-4 w-4" />
                  Manage Coupons
                </Link>
              </div>
            </div>
            <MessageFields
              item={{ badge_theme: 'white', icon: 'tag', ...coupon }}
              onChange={updateCoupon}
              placeholder="e.g. USE CODE ... AT CHECKOUT"
              values={liveValues}
            />
          </div>
        </section>

        {/* Messages */}
        <section className="rounded-3xl border border-cream-line bg-panel p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-line pb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink">
                Messages ({items.length})
              </h2>
              <p className="text-xs text-muted">Delivery, new arrivals and other updates.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink hover:border-ink"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gold px-4 text-xs font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
              >
                <Plus className="h-4 w-4" />
                Add Message
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-cream-line p-8 text-center text-sm text-muted">
              No messages. Use Add Message to write one.
            </p>
          ) : (
            <ul className="mt-4 grid items-start gap-4 xl:grid-cols-2">
              {items.map((item, index) => (
                <li
                  key={item.id || index}
                  className={`rounded-2xl border p-4 ${
                    item.is_active ? 'border-cream-line bg-cream' : 'border-dashed border-cream-line'
                  }`}
                >
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-sm font-extrabold text-white">
                      {index + 1}
                    </span>
                    <Switch
                      checked={Boolean(item.is_active)}
                      onChange={(value) => updateItem(index, { is_active: value })}
                      label={item.is_active ? 'Shown' : 'Hidden'}
                    />
                    <span className="ml-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        aria-label="Move up"
                        className={ICON_BUTTON}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === items.length - 1}
                        aria-label="Move down"
                        className={ICON_BUTTON}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        aria-label="Delete message"
                        className={`${ICON_BUTTON} !text-red-600 hover:!border-red-300`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  </div>
                  <MessageFields
                    item={item}
                    onChange={(change) => updateItem(index, change)}
                    placeholder="e.g. FREE SHIPPING ON ORDERS OVER {free_shipping}"
                    values={liveValues}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </fieldset>

      {/* Save */}
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
        <p
          role="status"
          className={`text-center text-sm font-semibold sm:mr-auto sm:pl-2 sm:text-left ${
            message ? (message.ok ? 'text-emerald-600' : 'text-red-600') : 'text-muted'
          }`}
        >
          {message?.text || (changed ? 'You have unsaved changes.' : 'No changes yet.')}
        </p>
        <button
          type="submit"
          disabled={saving || !changed}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </button>
      </div>
    </form>
  )
}
