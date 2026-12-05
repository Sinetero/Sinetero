'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CircleDollarSign,
  Download,
  Eye,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Overlay from '@/components/admin/Overlay'
import Dropdown from '@/components/admin/Dropdown'
import { ORDER_STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS } from '@/components/admin/orderOptions'
import { deleteOrder, updateOrderStatus, updatePaymentStatus } from '@/actions/admin/orders'
import { downloadCsv } from '@/lib/csv'
import { useToast } from '@/context/ToastContext'
import { SyncAllShiprocketButton } from './SyncAllShiprocketButton'
import ShipmentAutoSync from '@/components/ShipmentAutoSync'
import ColourDot from '@/components/ColourDot'

const STATUS = {
  pending: ['Pending', 'border-amber-300 bg-amber-100 text-amber-800'],
  processing: ['Processing', 'border-[#2F66AD]/40 bg-[#E4EDF9] text-[#1F4B86]'],
  shipped: ['Shipped', 'border-ink/30 bg-ink/10 text-ink'],
  delivered: ['Delivered', 'border-emerald-300 bg-emerald-100 text-emerald-700'],
  cancelled: ['Cancelled', 'border-red-300 bg-red-100 text-red-700'],
}
const PAYMENT = {
  paid: ['Paid', 'text-emerald-700'],
  pending: ['Not paid', 'text-amber-700'],
  failed: ['Failed', 'text-red-700'],
  refunded: ['Refunded', 'text-muted'],
}
const PERIODS = {
  all: 'All time',
  today: 'Today',
  week: 'Last 7 days',
  month: 'Last 30 days',
}
const SORTS = {
  newest: ['Newest first', (a, b) => String(b.created_at).localeCompare(String(a.created_at))],
  oldest: ['Oldest first', (a, b) => String(a.created_at).localeCompare(String(b.created_at))],
  amount: ['Highest amount', (a, b) => Number(b.total_amount) - Number(a.total_amount)],
}
const ROW_COLUMNS = 'xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)_130px_150px_150px]'
const SELECT =
  'h-11 min-w-0 rounded-xl border border-cream-line bg-white px-3 text-sm font-bold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`
// Fixed time zone so the server and the browser print the same time.
const formatDate = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
const indianDay = (value) =>
  new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

function inPeriod(order, period) {
  if (period === 'all') return true
  if (period === 'today') return indianDay(order.created_at) === indianDay(Date.now())
  const days = period === 'week' ? 7 : 30
  return Date.now() - new Date(order.created_at) < days * 24 * 60 * 60 * 1000
}

const isCod = (order) => ['COD', 'Cash on Delivery'].includes(order.payment_method)
const statusOf = (order) => (STATUS[order.order_status] ? order.order_status : 'pending')
const customerOf = (order) => ({
  name: order.profiles?.full_name || order.addresses?.full_name || 'Guest',
  phone: order.addresses?.phone || order.profiles?.phone || '',
  email: order.profiles?.email || '',
  place: [order.addresses?.city, order.addresses?.state].filter(Boolean).join(', '),
})
const itemText = (item) =>
  `${item.product_name}${item.variant_name ? ` (${item.variant_name})` : ''} x ${item.quantity}`

function Thumbnails({ items }) {
  return (
    <div className="flex shrink-0 -space-x-3">
      {items.slice(0, 3).map((item) => (
        <span
          key={item.id}
          className="relative h-14 w-12 overflow-hidden rounded-xl border-2 border-panel bg-cream shadow-xs"
        >
          <SmartImage src={item.image_url || '/images/fallback.svg'} alt="" sizes="48px" />
        </span>
      ))}
      {items.length > 3 && (
        <span className="relative flex h-14 w-12 items-center justify-center rounded-xl border-2 border-panel bg-ink text-xs font-extrabold text-white">
          +{items.length - 3}
        </span>
      )}
      {items.length === 0 && (
        <span className="flex h-14 w-12 items-center justify-center rounded-xl bg-cream text-muted">
          <Package className="h-5 w-5" />
        </span>
      )}
    </div>
  )
}

export function OrdersTableManager({
  initialOrders = [],
  initialStatus = 'all',
  shiprocketReady = false,
}) {
  const router = useRouter()
  const { showToast } = useToast()
  const [orders, setOrders] = useState(initialOrders)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(initialStatus)
  const [payment, setPayment] = useState('all')
  const [period, setPeriod] = useState('all')
  const [sort, setSort] = useState('newest')
  const [busyId, setBusyId] = useState(null)
  const [toCancel, setToCancel] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Fresh data arrives after a sync or when coming back to this page.
  useEffect(() => {
    setOrders(initialOrders)
  }, [initialOrders])

  const query = search.trim().toLowerCase().replace(/^#/, '')
  const shown = orders
    .filter((order) => {
      if (status !== 'all' && statusOf(order) !== status) return false
      if (payment !== 'all' && order.payment_status !== payment) return false
      if (!inPeriod(order, period)) return false
      if (!query) return true
      const customer = customerOf(order)
      return [
        order.order_number,
        customer.name,
        customer.email,
        customer.phone,
        order.courier_name,
        order.tracking_number,
        ...(order.order_items || []).map((item) => item.product_name),
      ].some((value) => value?.toLowerCase().includes(query))
    })
    .sort(SORTS[sort][1])

  const filtered = status !== 'all' || payment !== 'all' || period !== 'all' || Boolean(query)
  const clear = () => {
    setSearch('')
    setStatus('all')
    setPayment('all')
    setPeriod('all')
  }

  const count = (key) =>
    key === 'all' ? orders.length : orders.filter((o) => statusOf(o) === key).length
  const total = orders
    .filter((o) => statusOf(o) !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0)
  const today = orders.filter((o) => inPeriod(o, 'today')).length

  const change = (id, values) =>
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, ...values } : o)))

  const run = async (order, action, values, message) => {
    setBusyId(order.id)
    try {
      const result = await action()
      if (result.success) {
        change(order.id, values)
        showToast(message, 'success')
      } else {
        showToast(result.error || 'Could not update the order.', 'error')
      }
    } catch {
      showToast('Could not update the order.', 'error')
    }
    setBusyId(null)
    setToCancel(null)
  }

  const saveStatus = (order, next) =>
    run(
      order,
      () => updateOrderStatus(order.id, next),
      { order_status: next },
      `Order ${order.order_number} is now ${STATUS[next][0].toLowerCase()}.`
    )

  // Cancelling asks first; the other steps are saved right away.
  const pickStatus = (order, next) =>
    next === 'cancelled' ? setToCancel(order) : saveStatus(order, next)

  const markPaid = (order) =>
    run(
      order,
      () => updatePaymentStatus(order.id, 'paid'),
      { payment_status: 'paid' },
      `Payment of ${order.order_number} marked as received.`
    )

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteOrder(toDelete.id)
      if (result.success) {
        setOrders((list) => list.filter((o) => o.id !== toDelete.id))
        showToast(`Order ${toDelete.order_number} deleted.`, 'success')
        setToDelete(null)
        router.refresh()
      } else {
        showToast(result.error || 'Could not delete the order.', 'error')
      }
    } catch {
      showToast('Could not delete the order.', 'error')
    }
    setDeleting(false)
  }

  const download = () =>
    downloadCsv(
      `sinetero-orders-${indianDay(Date.now())}.csv`,
      ['Order', 'Date', 'Customer', 'Phone', 'Email', 'City', 'Items', 'Total', 'Method', 'Payment', 'Status'],
      shown.map((order) => {
        const customer = customerOf(order)
        return [
          order.order_number,
          formatDate(order.created_at),
          customer.name,
          customer.phone,
          customer.email,
          customer.place,
          (order.order_items || []).map(itemText).join('; '),
          order.total_amount,
          order.payment_method,
          order.payment_status,
          order.order_status,
        ]
      })
    )

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
              <ShoppingBag className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {orders.length} {orders.length === 1 ? 'order' : 'orders'}
              </p>
              <p className="text-sm text-white/70">
                {today} today, {money(total)} in orders that are not cancelled
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {shiprocketReady && <SyncAllShiprocketButton />}
            {shiprocketReady && <ShipmentAutoSync scope="all" />}
            <button
              type="button"
              onClick={download}
              disabled={!shown.length}
              className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink transition-colors hover:bg-white disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </button>
          </div>
        </div>
      </section>

      {!shiprocketReady && (
        <p className="flex items-start gap-3 rounded-2xl bg-[#FFF3D1] p-4 text-sm text-ink">
          <Truck className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Shiprocket is not set up, so delivery status is not fetched automatically. Change the
            order status here yourself.
          </span>
        </p>
      )}

      {/* Filters and search */}
      <div className="space-y-2 rounded-2xl border border-cream-line bg-panel p-3">
        <div className="flex flex-wrap gap-2">
          {['all', ...Object.keys(STATUS)].map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => setStatus(key)}
              className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors ${
                status === key
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              {key === 'all' ? 'All' : STATUS[key][0]} ({count(key)})
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 xl:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order number, customer, phone or product"
              aria-label="Search orders"
              className={`${SELECT} w-full !pl-10 !font-semibold`}
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:w-[540px]">
            <Dropdown
              label="Payment"
              value={payment}
              onChange={setPayment}
              options={[{ value: 'all', label: 'All payments' }, ...PAYMENT_STATUS_OPTIONS]}
            />
            <Dropdown
              label="Date"
              value={period}
              onChange={setPeriod}
              options={Object.entries(PERIODS).map(([value, label]) => ({ value, label }))}
            />
            <Dropdown
              label="Sort"
              value={sort}
              onChange={setSort}
              options={Object.entries(SORTS).map(([value, [label]]) => ({ value, label }))}
            />
          </div>
        </div>
      </div>

      {filtered && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-sm text-muted">
            Showing {shown.length} of {orders.length}
          </p>
          <button
            type="button"
            onClick={clear}
            className="flex items-center gap-1.5 rounded-xl border border-cream-line bg-white px-3 py-2 text-xs font-bold text-ink hover:border-ink"
          >
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-14 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-display text-lg font-extrabold text-ink">
            {orders.length ? 'No order matches' : 'No orders yet'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {orders.length
              ? 'Change the filters or the search.'
              : 'Orders placed on the website appear here.'}
          </p>
        </div>
      ) : (
        <div>
          <div
            aria-hidden="true"
            className={`mb-2 hidden gap-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-muted xl:grid ${ROW_COLUMNS}`}
          >
            <span>Order</span>
            <span>Customer</span>
            <span>Amount</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          <ul className="space-y-3">
            {shown.map((order) => {
              const customer = customerOf(order)
              const items = order.order_items || []
              const state = statusOf(order)
              const [paymentLabel, paymentStyle] = PAYMENT[order.payment_status] || PAYMENT.pending
              const busy = busyId === order.id
              return (
                <li
                  key={order.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-panel p-3 shadow-xs transition-shadow hover:shadow-card xl:grid xl:items-center ${ROW_COLUMNS} ${
                    state === 'pending' ? 'border-gold-bright' : 'border-cream-line'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Thumbnails items={items} />
                    <div className="min-w-0">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        prefetch={false}
                        className="block truncate font-display text-sm font-extrabold text-ink hover:text-gold"
                      >
                        {order.order_number}
                      </Link>
                      <p className="truncate text-xs text-muted">{formatDate(order.created_at)}</p>
                      <p
                        className="truncate text-xs font-semibold text-ink"
                        title={items.map(itemText).join(', ')}
                      >
                        {items.length > 0 && <ColourDot productId={items[0].product_id} variant={items[0].variant_name} />}
                        {items.length ? itemText(items[0]) : 'No items'}
                        {items.length > 1 && `, +${items.length - 1} more`}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-ink">{customer.name}</p>
                    <p className="truncate text-xs text-muted">
                      {customer.phone || customer.email || 'No contact'}
                    </p>
                    {customer.place && (
                      <p className="truncate text-xs text-muted">{customer.place}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 xl:contents">
                    <div>
                      <p className="font-display text-base font-extrabold text-ink">
                        {money(order.total_amount)}
                      </p>
                      <p className="text-xs text-muted">
                        {isCod(order) ? 'COD' : 'Online'},{' '}
                        <span className={`font-extrabold ${paymentStyle}`}>{paymentLabel}</span>
                      </p>
                      {isCod(order) && state === 'delivered' && order.payment_status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => markPaid(order)}
                          disabled={Boolean(busyId)}
                          className="mt-1 flex items-center gap-1 text-xs font-extrabold text-ink underline disabled:opacity-50"
                        >
                          <CircleDollarSign className="h-3.5 w-3.5" />
                          Mark as paid
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-[140px]">
                        <Dropdown
                          label={`Status of order ${order.order_number}`}
                          value={state}
                          options={ORDER_STATUS_OPTIONS}
                          onChange={(next) => pickStatus(order, next)}
                          disabled={Boolean(busyId)}
                          className={`!h-10 !text-xs ${STATUS[state][1]}`}
                        />
                      </div>
                      {busy && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink" />}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      prefetch={false}
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => setToDelete(order)}
                      aria-label={`Delete order ${order.order_number}`}
                      title="Delete"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {toCancel && (
        <Overlay onClose={() => !busyId && setToCancel(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <X className="h-6 w-6" />
            </span>
            <h2
              id="cancel-order-title"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              Cancel order {toCancel.order_number}?
            </h2>
            <p className="mt-2 text-sm text-muted">
              Stock is not added back by itself, so update it in Products.
              {toCancel.payment_status === 'paid' &&
                ' This order is paid, and no money is sent back from here.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setToCancel(null)}
                disabled={Boolean(busyId)}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={() => saveStatus(toCancel, 'cancelled')}
                disabled={Boolean(busyId)}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busyId && <Loader2 className="h-4 w-4 animate-spin" />}
                Cancel Order
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-order-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="delete-order-title"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              Delete order {toDelete.order_number}?
            </h2>
            <p className="mt-2 text-sm text-muted">
              The order and its items are removed for good, also from the customer&apos;s account.
              To keep a record, set it to Cancelled instead.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setToDelete(null)}
                disabled={deleting}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
