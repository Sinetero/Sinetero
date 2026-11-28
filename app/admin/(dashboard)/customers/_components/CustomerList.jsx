'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Copy,
  Download,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react'
import Overlay from '@/components/admin/Overlay'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import { toggleCustomerStatus } from '@/actions/admin/customers'
import { useToast } from '@/context/ToastContext'

const MONTH = 30 * 24 * 60 * 60 * 1000
const ROW_COLUMNS = 'xl:grid-cols-[minmax(0,1fr)_125px_135px_105px_90px_220px]'

const money = (value) => `₹${Math.round(value || 0).toLocaleString('en-IN')}`
// Fixed time zone so the server and the browser print the same day.
const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
const isNew = (customer) => Date.now() - new Date(customer.joined) < MONTH

const FILTERS = [
  ['all', 'All', () => true],
  ['ordered', 'Ordered', (c) => c.orderCount > 0],
  ['none', 'No Orders', (c) => c.orderCount === 0],
  ['new', 'New (30 days)', isNew],
  ['suspended', 'Suspended', (c) => !c.active],
]
const SORTS = {
  newest: ['Newest first', (a, b) => String(b.joined).localeCompare(String(a.joined))],
  orders: ['Most orders', (a, b) => b.orderCount - a.orderCount],
  value: ['Highest order value', (a, b) => b.orderValue - a.orderValue],
  name: ['Name A to Z', (a, b) => a.name.localeCompare(b.name)],
}

// A spreadsheet must never read a cell as a formula.
const csvCell = (value) => {
  const text = String(value ?? '').replace(/"/g, '""')
  return `"${/^[=+\-@\t\r]/.test(text) ? `'${text}` : text}"`
}

function contactLinks({ email, phone }) {
  const digits = phone.replace(/\D/g, '')
  return {
    // The address is encoded so it cannot add anything else to the email.
    email: `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`,
    // WhatsApp needs the country code; ten digit numbers are Indian.
    whatsapp: digits ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}` : '',
    call: digits ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
  }
}

function Avatar({ customer }) {
  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-extrabold uppercase ${
        customer.active ? 'bg-[#FFF0C7] text-ink' : 'bg-red-100 text-red-700'
      }`}
    >
      {customer.name.charAt(0)}
    </span>
  )
}

function Status({ active }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
        active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-600 text-white'
      }`}
    >
      {active ? 'Active' : 'Suspended'}
    </span>
  )
}

function StatusButton({ customer, busy, onClick, className = '' }) {
  const Icon = customer.active ? UserX : UserCheck
  return (
    <button
      type="button"
      onClick={() => onClick(customer)}
      disabled={busy}
      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
        customer.active
          ? 'border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50'
          : 'bg-emerald-600 text-white hover:bg-emerald-700'
      } ${className}`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      {customer.active ? 'Suspend' : 'Activate'}
    </button>
  )
}

function CustomerModal({ customer, ordersKnown, busy, onClose, onCopy, onStatus }) {
  const links = contactLinks(customer)
  const reply =
    'flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-extrabold transition-colors'
  const tiles = [
    ['Orders', ordersKnown ? customer.orderCount : '-'],
    ['Order value', ordersKnown ? money(customer.orderValue) : '-'],
    ['Last order', customer.lastOrder ? formatDate(customer.lastOrder) : 'None'],
  ]

  return (
    <Overlay onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-panel shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-5 py-4 text-white">
          <div className="min-w-0">
            <h2 id="customer-title" className="truncate font-display text-lg font-extrabold">
              {customer.name}
            </h2>
            <p className="text-xs text-white/65">
              Joined {formatDate(customer.joined)}
              {customer.subscriber && ' · Email subscriber'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Status active={customer.active} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-gold hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-3 gap-2">
            {tiles.map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-cream-line bg-cream p-3 text-center"
              >
                <p className="break-words font-display text-base font-extrabold text-ink sm:text-lg">
                  {value}
                </p>
                <p className="text-xs text-muted">{label}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {[
              [Mail, customer.email],
              [Phone, customer.phone],
            ].map(
              ([Icon, value]) =>
                value && (
                  <div
                    key={value}
                    className="flex items-center gap-3 rounded-2xl border border-cream-line p-3"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-ink" />
                    <span className="min-w-0 flex-1 break-all text-sm font-bold text-ink">
                      {value}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopy(value)}
                      aria-label={`Copy ${value}`}
                      title="Copy"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cream-line bg-white text-ink hover:border-ink"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                )
            )}
            <div className="flex flex-wrap gap-2">
              <a
                href={links.email}
                className={`${reply} bg-ink text-white hover:bg-gold hover:text-ink`}
              >
                <Mail className="h-4 w-4" />
                Email
              </a>
              {links.whatsapp && (
                <a
                  href={links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${reply} bg-[#25D366] text-white hover:bg-[#1DAF54]`}
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  WhatsApp
                </a>
              )}
              {links.call && (
                <a
                  href={links.call}
                  className={`${reply} border border-cream-line bg-white text-ink hover:border-ink`}
                >
                  <Phone className="h-4 w-4" />
                  Call
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-extrabold text-ink">Recent orders</h3>
            {customer.recentOrders.length === 0 ? (
              <p className="text-sm text-muted">
                {ordersKnown ? 'No orders yet.' : 'Orders could not be loaded.'}
              </p>
            ) : (
              <ul className="space-y-2">
                {customer.recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      prefetch={false}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-cream-line p-3 hover:border-ink"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-extrabold text-ink">
                          {order.order_number}
                        </span>
                        <span className="text-xs text-muted">{formatDate(order.created_at)}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-extrabold text-ink">
                          {money(order.total_amount)}
                        </span>
                        <span className="text-xs capitalize text-muted">{order.order_status}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-extrabold text-ink">Saved addresses</h3>
            {customer.addresses.length === 0 ? (
              <p className="text-sm text-muted">No address saved.</p>
            ) : (
              <ul className="space-y-2">
                {customer.addresses.map((address) => (
                  <li
                    key={address.id}
                    className="flex gap-3 rounded-2xl border border-cream-line p-3 text-sm"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                    <p className="min-w-0 break-words text-ink">
                      <strong>{address.full_name}</strong>
                      {address.is_default && <span className="text-muted"> (default)</span>}
                      <br />
                      {[address.address_line_1, address.address_line_2, address.city, address.state]
                        .filter(Boolean)
                        .join(', ')}{' '}
                      {address.postal_code}
                      <br />
                      <span className="text-muted">{address.phone}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-cream-line p-4">
          <StatusButton customer={customer} busy={busy} onClick={onStatus} className="!px-5" />
        </div>
      </div>
    </Overlay>
  )
}

export default function CustomerList({ initialCustomers = [], ordersKnown = true }) {
  const { showToast } = useToast()
  const [customers, setCustomers] = useState(initialCustomers)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('newest')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [toSuspend, setToSuspend] = useState(null)

  const query = search.trim().toLowerCase()
  const test = FILTERS.find(([key]) => key === filter)[2]
  const shown = customers
    .filter(
      (c) =>
        test(c) &&
        (!query || [c.name, c.email, c.phone].some((v) => v.toLowerCase().includes(query)))
    )
    .sort(SORTS[sort][1])
  const open = customers.find((c) => c.id === openId)
  const count = (check) => customers.filter(check).length

  const setActive = async (customer, active) => {
    setBusyId(customer.id)
    try {
      const result = await toggleCustomerStatus(customer.id, active)
      if (result.success) {
        setCustomers((list) => list.map((c) => (c.id === customer.id ? { ...c, active } : c)))
        showToast(
          result.warning || `${customer.name} is ${active ? 'active again' : 'suspended'}.`,
          result.warning ? 'info' : 'success'
        )
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not update the account.', 'error')
    }
    setBusyId(null)
    setToSuspend(null)
  }

  // Suspending asks first; activating does not.
  const changeStatus = (customer) =>
    customer.active ? setToSuspend(customer) : setActive(customer, true)

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      showToast('Copied.', 'success')
    } catch {
      showToast('Could not copy.', 'error')
    }
  }

  const download = () => {
    const header = ['Name', 'Email', 'Phone', 'Orders', 'Order value', 'Joined', 'Status']
    const lines = shown.map((c) =>
      [
        c.name,
        c.email,
        c.phone,
        ordersKnown ? c.orderCount : '',
        ordersKnown ? Math.round(c.orderValue) : '',
        formatDate(c.joined),
        c.active ? 'Active' : 'Suspended',
      ]
        .map(csvCell)
        .join(',')
    )
    // The first character tells Excel the file is UTF-8.
    const file = new Blob([`﻿${[header.join(','), ...lines].join('\n')}`], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `sinetero-customers-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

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
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink">
              <Users className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {customers.length} {customers.length === 1 ? 'customer' : 'customers'}
              </p>
              <p className="text-sm text-white/70">
                {count(isNew)} joined in the last 30 days
                {ordersKnown && `, ${count((c) => c.orderCount > 0)} have ordered`}
              </p>
            </div>
          </div>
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
      </section>

      {/* Filters, search and order */}
      <div className="space-y-2 rounded-2xl border border-cream-line bg-panel p-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(([key, label, check]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors ${
                filter === key
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              {label} ({count(check)})
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone"
              aria-label="Search customers"
              className="h-11 w-full rounded-xl border border-cream-line bg-white pl-10 pr-4 text-sm font-semibold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort"
            className="h-11 rounded-xl border border-cream-line bg-white px-3 text-sm font-bold text-ink focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20"
          >
            {Object.entries(SORTS).map(([key, [label]]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-cream-line bg-panel px-5 py-14 text-center">
          <Users className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-display text-lg font-extrabold text-ink">
            {customers.length ? 'No customer matches' : 'No customers yet'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {customers.length
              ? 'Change the filter or the search.'
              : 'People who create an account appear here.'}
          </p>
        </div>
      ) : (
        <div>
          <div
            aria-hidden="true"
            className={`mb-2 hidden gap-3 px-4 text-[11px] font-extrabold uppercase tracking-wider text-muted xl:grid ${ROW_COLUMNS}`}
          >
            <span>Customer</span>
            <span>Phone</span>
            <span>Orders</span>
            <span>Joined</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          <ul className="space-y-2">
            {shown.map((customer) => (
              <li
                key={customer.id}
                className={`flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-xs transition-shadow hover:shadow-card xl:grid xl:items-center ${ROW_COLUMNS}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar customer={customer} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-ink">{customer.name}</p>
                    <p className="truncate text-sm text-muted" title={customer.email}>
                      {customer.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 xl:contents">
                  <span className="truncate text-sm font-semibold text-ink">
                    {customer.phone || <span className="text-muted">No phone</span>}
                  </span>
                  <span className="text-sm">
                    <span className="block font-extrabold text-ink">
                      {ordersKnown
                        ? `${customer.orderCount} ${customer.orderCount === 1 ? 'order' : 'orders'}`
                        : '-'}
                    </span>
                    {ordersKnown && customer.orderCount > 0 && (
                      <span className="text-xs text-muted">{money(customer.orderValue)}</span>
                    )}
                  </span>
                  <span className="text-xs font-semibold text-muted">
                    {formatDate(customer.joined)}
                  </span>
                  <span>
                    <Status active={customer.active} />
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenId(customer.id)}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                  >
                    <Eye className="h-4 w-4" />
                    View
                  </button>
                  <StatusButton
                    customer={customer}
                    busy={busyId === customer.id}
                    onClick={changeStatus}
                    className="flex-1"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Only one popup at a time: the suspend question replaces the details. */}
      {open && !toSuspend && (
        <CustomerModal
          customer={open}
          ordersKnown={ordersKnown}
          busy={busyId === open.id}
          onClose={() => setOpenId(null)}
          onCopy={copy}
          onStatus={changeStatus}
        />
      )}

      {toSuspend && (
        <Overlay onClose={() => !busyId && setToSuspend(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="suspend-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <UserX className="h-6 w-6" />
            </span>
            <h2
              id="suspend-title"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              Suspend {toSuspend.name}?
            </h2>
            <p className="mt-2 text-sm text-muted">
              They cannot log in or place new orders. Their account and past orders are kept, and
              you can activate them again.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setToSuspend(null)}
                disabled={Boolean(busyId)}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setActive(toSuspend, false)}
                disabled={Boolean(busyId)}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busyId && <Loader2 className="h-4 w-4 animate-spin" />}
                Suspend
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
