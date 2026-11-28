'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  Printer,
  Save,
  ShoppingBag,
  Trash2,
  TriangleAlert,
  Truck,
  User,
  X,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Overlay from '@/components/admin/Overlay'
import Dropdown from '@/components/admin/Dropdown'
import { ORDER_STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS } from '@/components/admin/orderOptions'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import {
  deleteOrder,
  updateDeliveryTracking,
  updateOrderStatus,
  updatePaymentStatus,
} from '@/actions/admin/orders'
import { useToast } from '@/context/ToastContext'
import PackingSlip from './PackingSlip'
import { ShiprocketPanel } from './ShiprocketPanel'

const FAILED = 'Could not update the order. Please try again.'
const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-5'
const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const STATUS = {
  pending: ['Pending', 'bg-gold text-ink'],
  processing: ['Processing', 'bg-[#E4EDF9] text-[#1F4B86]'],
  shipped: ['Shipped', 'bg-white text-ink'],
  delivered: ['Delivered', 'bg-emerald-100 text-emerald-700'],
  cancelled: ['Cancelled', 'bg-red-600 text-white'],
}
const PAYMENT = {
  pending: ['Not paid', 'bg-gold text-ink'],
  paid: ['Paid', 'bg-emerald-100 text-emerald-700'],
  failed: ['Failed', 'bg-red-600 text-white'],
  refunded: ['Refunded', 'bg-white text-ink'],
}
// The usual path of an order: status, label, time field, icon.
const STEPS = [
  ['pending', 'Order Placed', 'created_at', ShoppingBag],
  ['processing', 'Processing', null, Package],
  ['shipped', 'Shipped', 'shipped_at', Truck],
  ['delivered', 'Delivered', 'delivered_at', PackageCheck],
]

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`
// Fixed time zone so the server and the browser print the same time.
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : ''

function Title({ icon: Icon, children, aside }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 font-display text-base font-extrabold text-ink">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0C7]">
          <Icon className="h-4 w-4" />
        </span>
        {children}
      </h2>
      {aside}
    </div>
  )
}

function CopyButton({ value, label, onCopy }) {
  return (
    <button
      type="button"
      onClick={() => onCopy(value)}
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cream-line bg-white text-ink hover:border-ink"
    >
      <Copy className="h-4 w-4" />
    </button>
  )
}

function Tracking({ order, working, onSave }) {
  const saved = {
    courier_name: order.courier_name || '',
    tracking_number: order.tracking_number || '',
    tracking_url: order.tracking_url || '',
    shipment_notes: order.shipment_notes || '',
  }
  const [form, setForm] = useState(saved)
  const changed = Object.keys(saved).some((key) => form[key] !== saved[key])
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSave(form)
      }}
      className={CARD}
    >
      <Title icon={Truck}>Delivery tracking</Title>
      <div className="grid gap-3 md:grid-cols-2">
        {[
          ['courier_name', 'Courier', 'Delhivery', 80],
          ['tracking_number', 'Tracking number', 'AWB number', 80],
        ].map(([key, label, placeholder, max]) => (
          <label key={key} className="block">
            <span className="mb-1.5 block text-xs font-extrabold text-ink">{label}</span>
            <input
              value={form[key]}
              onChange={set(key)}
              placeholder={placeholder}
              maxLength={max}
              className={`${INPUT} h-11`}
            />
          </label>
        ))}
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-extrabold text-ink">Tracking link</span>
          <input
            type="url"
            value={form.tracking_url}
            onChange={set('tracking_url')}
            placeholder="https://..."
            maxLength={500}
            className={`${INPUT} h-11`}
          />
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-extrabold text-ink">
            Private note (customers do not see it)
          </span>
          <textarea
            value={form.shipment_notes}
            onChange={set('shipment_notes')}
            rows={2}
            maxLength={1000}
            className={`${INPUT} resize-y py-3`}
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
        <p className="mr-auto text-xs text-muted">
          The customer sees the tracking number and link on their order page.
        </p>
        <button
          type="submit"
          disabled={working || !changed}
          className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
        >
          <Save className="h-4 w-4" />
          Save Tracking
        </button>
      </div>
    </form>
  )
}

export function OrderDetail({ order, shiprocketReady = false }) {
  const router = useRouter()
  const { showToast } = useToast()
  const [refreshing, startTransition] = useTransition()
  const [busy, setBusy] = useState(null)
  // 'cancel' or 'delete' while the question is open
  const [asking, setAsking] = useState(null)
  const working = busy !== null || refreshing

  const status = STATUS[order.order_status] ? order.order_status : 'pending'
  const payment = PAYMENT[order.payment_status] ? order.payment_status : 'pending'
  const items = order.order_items
  const units = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
  const isCod = ['COD', 'Cash on Delivery'].includes(order.payment_method)
  const cancelled = status === 'cancelled'
  const stepIndex = STEPS.findIndex(([key]) => key === status)
  const next = cancelled ? null : STEPS[stepIndex + 1]

  const subtotal = Number(order.subtotal ?? order.total_amount ?? 0)
  const shipping = Number(order.shipping_cost ?? 0)
  const total = Number(order.total_amount ?? 0)
  // COD charge and discounts are not stored on their own, only in the total.
  const other = Math.round((total - subtotal - shipping) * 100) / 100

  const address = order.addresses
  const name = order.profiles?.full_name || address?.full_name || 'Guest'
  const email = order.profiles?.email || ''
  const phone = address?.phone || order.profiles?.phone || ''
  const digits = phone.replace(/\D/g, '')
  const hello = `Hi ${name.split(' ')[0]}, this is SINETERO about your order ${order.order_number}.`
  const addressText = address
    ? [
        address.full_name,
        address.address_line_1,
        address.address_line_2,
        `${address.city}, ${address.state} ${address.postal_code}`,
        `Phone: ${address.phone}`,
      ]
        .filter(Boolean)
        .join('\n')
    : ''

  const events = [
    ['Order placed', order.created_at],
    ['Payment received', order.paid_at],
    ['Shipped', order.shipped_at],
    ['Delivered', order.delivered_at],
    ['Cancelled', order.cancelled_at],
  ].filter(([, time]) => time)

  const run = async (key, action, message) => {
    setBusy(key)
    try {
      const result = await action()
      if (result.success) {
        showToast(message, 'success')
        startTransition(() => router.refresh())
      } else {
        showToast(result.error || FAILED, 'error')
      }
    } catch {
      showToast(FAILED, 'error')
    }
    setBusy(null)
    setAsking(null)
  }

  const setStatus = (value) =>
    value === 'cancelled'
      ? setAsking('cancel')
      : run(
          'status',
          () => updateOrderStatus(order.id, value),
          `Order is now ${STATUS[value][0].toLowerCase()}.`
        )

  const setPayment = (value) =>
    run(
      'payment',
      () => updatePaymentStatus(order.id, value),
      `Payment is now ${PAYMENT[value][0].toLowerCase()}.`
    )

  const remove = async () => {
    setBusy('delete')
    try {
      const result = await deleteOrder(order.id)
      if (result.success) {
        showToast('Order deleted.', 'success')
        router.push('/admin/orders')
        return
      }
      showToast(result.error || 'Could not delete the order.', 'error')
    } catch {
      showToast('Could not delete the order.', 'error')
    }
    setBusy(null)
    setAsking(null)
  }

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      showToast('Copied.', 'success')
    } catch {
      showToast('Could not copy.', 'error')
    }
  }

  const headerButton =
    'flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright'
  const contact =
    'flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-extrabold transition-colors'

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
              Order
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-all font-display text-2xl font-extrabold">
                {order.order_number}
              </h1>
              <button
                type="button"
                onClick={() => copy(order.order_number)}
                aria-label="Copy order number"
                title="Copy order number"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-gold hover:text-ink"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-white/70">Placed {formatDate(order.created_at)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS[status][1]}`}
              >
                {STATUS[status][0]}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${PAYMENT[payment][1]}`}
              >
                {isCod ? 'COD' : 'Online'}, {PAYMENT[payment][0]}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/orders" className={headerButton}>
              All Orders
            </Link>
            <button type="button" onClick={() => window.print()} className={headerButton}>
              <Printer className="h-4 w-4" />
              Packing Slip
            </button>
            <button
              type="button"
              onClick={() => setAsking('delete')}
              disabled={working}
              className="flex h-11 items-center gap-2 rounded-xl border border-white/30 bg-ink px-4 text-sm font-bold text-white transition-colors hover:bg-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      </section>

      {!isCod && payment !== 'paid' && payment !== 'refunded' && (
        <p className="flex items-start gap-3 rounded-2xl bg-[#FFF3D1] p-4 text-sm font-semibold text-ink">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          The online payment for this order was not completed. Do not ship it.
        </p>
      )}
      {/stock update failed/i.test(order.shipment_notes || '') && (
        <p className="flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          This order is paid but its stock was not reduced. Check the stock of these items.
        </p>
      )}

      {/* Where the order is */}
      <section className={CARD}>
        {cancelled ? (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
              <X className="h-6 w-6" />
            </span>
            <div className="mr-auto">
              <p className="font-display text-lg font-extrabold text-ink">This order is cancelled</p>
              {order.cancelled_at && (
                <p className="text-sm text-muted">{formatDate(order.cancelled_at)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setStatus('pending')}
              disabled={working}
              className="h-11 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
            >
              Reopen Order
            </button>
          </div>
        ) : (
          <>
            <ol className="grid grid-cols-4">
              {STEPS.map(([key, label, field, Icon], i) => {
                const done = i <= stepIndex
                return (
                  <li
                    key={key}
                    aria-current={i === stepIndex ? 'step' : undefined}
                    className="relative flex flex-col items-center px-1 text-center"
                  >
                    {i > 0 && (
                      <span
                        aria-hidden="true"
                        className={`absolute right-1/2 top-5 h-1 w-full ${done ? 'bg-gold' : 'bg-cream-deep'}`}
                      />
                    )}
                    <span
                      className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-full ${
                        done ? 'bg-gold text-ink' : 'bg-cream-deep text-muted'
                      } ${i === stepIndex ? 'ring-4 ring-gold-bright/30' : ''}`}
                    >
                      {i < stepIndex ? (
                        <Check className="h-5 w-5" strokeWidth={3} />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                    </span>
                    <span
                      className={`mt-2 text-xs font-extrabold sm:text-sm ${done ? 'text-ink' : 'text-muted'}`}
                    >
                      {label}
                    </span>
                    {done && field && order[field] && (
                      <span className="hidden text-xs text-muted sm:block">
                        {formatDate(order[field])}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-cream-line pt-4">
              <div className="mr-auto flex items-center gap-2 text-xs font-extrabold text-ink">
                Change status
                <div className="w-44">
                  <Dropdown
                    label="Order status"
                    value={status}
                    options={ORDER_STATUS_OPTIONS}
                    onChange={setStatus}
                    disabled={working}
                  />
                </div>
              </div>
              {status !== 'delivered' && (
                <button
                  type="button"
                  onClick={() => setAsking('cancel')}
                  disabled={working}
                  className="h-11 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-red-600 hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                >
                  Cancel Order
                </button>
              )}
              {next && (
                <button
                  type="button"
                  onClick={() => setStatus(next[0])}
                  disabled={working}
                  className="flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-extrabold text-white hover:bg-gold hover:text-ink disabled:opacity-50"
                >
                  {working && <Loader2 className="h-4 w-4 animate-spin" />}
                  Mark as {next[1]}
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {/* Items and amounts */}
          <section className={CARD}>
            <Title icon={Package}>
              Items ({units} {units === 1 ? 'piece' : 'pieces'})
            </Title>
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-cream-line p-2.5"
                >
                  <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                    <SmartImage src={item.image_url || '/images/fallback.svg'} alt="" sizes="64px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-extrabold text-ink">
                      {item.product_name}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#FFF0C7] px-2 py-0.5 text-xs font-extrabold text-ink">
                        {item.variant_name || 'Standard'}
                      </span>
                      <span className="text-xs text-muted">
                        {money(item.price_at_purchase)} x {item.quantity}
                      </span>
                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs font-bold text-ink underline"
                        >
                          View
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </p>
                  </div>
                  <p className="shrink-0 font-display text-base font-extrabold text-ink">
                    {money(item.line_total)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="ml-auto mt-4 max-w-sm space-y-2 border-t border-cream-line pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-bold text-ink">{money(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Shipping</dt>
                <dd className="font-bold text-ink">{shipping ? money(shipping) : 'Free'}</dd>
              </div>
              {other !== 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">
                    {other > 0 ? 'COD and other charges' : 'Discount'}
                  </dt>
                  <dd className={`font-bold ${other < 0 ? 'text-emerald-700' : 'text-ink'}`}>
                    {other < 0 ? '- ' : ''}
                    {money(Math.abs(other))}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3 rounded-xl bg-ink px-4 py-3 text-white">
                <dt className="font-extrabold">Total</dt>
                <dd className="font-display text-lg font-extrabold text-gold-bright">
                  {money(total)}
                </dd>
              </div>
            </dl>
          </section>

          <Tracking
            // Starts again whenever the saved values change.
            key={[
              order.courier_name,
              order.tracking_number,
              order.tracking_url,
              order.shipment_notes,
            ].join('|')}
            order={order}
            working={working}
            onSave={(fields) =>
              run('tracking', () => updateDeliveryTracking(order.id, fields), 'Tracking saved.')
            }
          />

          {(shiprocketReady || order.shiprocket_order_id) && (
            <ShiprocketPanel
              orderId={order.id}
              shiprocketOrderId={order.shiprocket_order_id}
              awbCode={order.shiprocket_awb_code}
              courierName={order.courier_name}
              trackingUrl={order.tracking_url}
              paymentMethod={order.payment_method}
              paymentStatus={order.payment_status}
              itemUnits={units}
            />
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <section className={CARD}>
            <Title icon={User}>Customer</Title>
            <p className="break-words text-base font-extrabold text-ink">{name}</p>
            {[email, phone].filter(Boolean).map((value) => (
              <div key={value} className="mt-2 flex items-center gap-2">
                <span className="min-w-0 flex-1 break-all text-sm font-semibold text-ink">
                  {value}
                </span>
                <CopyButton value={value} label={value} onCopy={copy} />
              </div>
            ))}
            <div className="mt-3 flex flex-wrap gap-2">
              {email && (
                <a
                  href={`mailto:${encodeURIComponent(email).replace(/%40/g, '@')}?subject=${encodeURIComponent(`Your order ${order.order_number}`)}&body=${encodeURIComponent(hello)}`}
                  className={`${contact} bg-ink text-white hover:bg-gold hover:text-ink`}
                >
                  <Mail className="h-4 w-4" />
                  Email
                </a>
              )}
              {digits && (
                <>
                  {/* Ten digit numbers are Indian and need the country code. */}
                  <a
                    href={`https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(hello)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${contact} bg-[#25D366] text-white hover:bg-[#1DAF54]`}
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                    className={`${contact} border border-cream-line bg-white text-ink hover:border-ink`}
                  >
                    <Phone className="h-4 w-4" />
                    Call
                  </a>
                </>
              )}
            </div>
          </section>

          <section className={CARD}>
            <Title
              icon={MapPin}
              aside={
                address && <CopyButton value={addressText} label="address" onCopy={copy} />
              }
            >
              Shipping address
            </Title>
            {address ? (
              <p className="break-words text-sm leading-relaxed text-ink">
                <strong>{address.full_name}</strong>
                <br />
                {address.address_line_1}
                {address.address_line_2 && (
                  <>
                    <br />
                    {address.address_line_2}
                  </>
                )}
                <br />
                {address.city}, {address.state} {address.postal_code}
                <br />
                <span className="text-muted">
                  {[address.phone, address.alternate_phone].filter(Boolean).join(', ')}
                </span>
              </p>
            ) : (
              <p className="text-sm text-muted">No address saved.</p>
            )}
          </section>

          <section className={CARD}>
            <Title icon={CreditCard}>Payment</Title>
            <p className="text-sm text-ink">
              {isCod ? 'Cash on Delivery' : order.payment_method || 'Online payment'}
            </p>
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-extrabold text-ink">Payment status</p>
              <Dropdown
                label="Payment status"
                value={payment}
                options={PAYMENT_STATUS_OPTIONS}
                onChange={setPayment}
                disabled={working}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted">
              This only records the status. No money is moved from here.
            </p>
            {isCod && payment !== 'paid' && !cancelled && (
              <button
                type="button"
                onClick={() => setPayment('paid')}
                disabled={working}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                Mark as Paid
              </button>
            )}
            {[
              ['Razorpay order ID', order.razorpay_order_id],
              ['Razorpay payment ID', order.razorpay_payment_id],
            ].map(
              ([label, value]) =>
                value && (
                  <div
                    key={label}
                    className="mt-3 flex items-center gap-2 border-t border-cream-line pt-3"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted">{label}</span>
                      <span className="block break-all text-xs font-bold text-ink">{value}</span>
                    </span>
                    <CopyButton value={value} label={label} onCopy={copy} />
                  </div>
                )
            )}
          </section>

          <section className={CARD}>
            <Title icon={Check}>History</Title>
            <ol className="space-y-3">
              {events.map(([label, time]) => (
                <li key={label} className="flex gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-gold" />
                  <span>
                    <span className="block text-sm font-extrabold text-ink">{label}</span>
                    <span className="text-xs text-muted">{formatDate(time)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <PackingSlip
        order={order}
        date={formatDate(order.created_at)}
        collect={isCod && payment !== 'paid' && !cancelled}
      />

      {asking && (
        <Overlay onClose={() => busy === null && setAsking(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="order-question"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              {asking === 'delete' ? <Trash2 className="h-6 w-6" /> : <X className="h-6 w-6" />}
            </span>
            <h2
              id="order-question"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              {asking === 'delete' ? 'Delete' : 'Cancel'} order {order.order_number}?
            </h2>
            <p className="mt-2 text-sm text-muted">
              {asking === 'delete'
                ? 'The order and its items are removed for good, also from the customer’s account. To keep a record, cancel it instead.'
                : `Stock is not added back by itself, so update it in Products.${
                    payment === 'paid' ? ' This order is paid, and no money is sent back from here.' : ''
                  }`}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAsking(null)}
                disabled={busy !== null}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
              >
                {asking === 'delete' ? 'Cancel' : 'Keep Order'}
              </button>
              <button
                type="button"
                onClick={
                  asking === 'delete'
                    ? remove
                    : () =>
                        run(
                          'status',
                          () => updateOrderStatus(order.id, 'cancelled'),
                          'Order cancelled.'
                        )
                }
                disabled={busy !== null}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy !== null && <Loader2 className="h-4 w-4 animate-spin" />}
                {asking === 'delete' ? 'Delete' : 'Cancel Order'}
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
