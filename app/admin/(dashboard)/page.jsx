import { requireAdmin } from '@/lib/adminAuth'
import {
  AlertTriangle,
  Clock,
  FolderPlus,
  Hourglass,
  Image as ImageIcon,
  IndianRupee,
  MessageSquare,
  Package,
  PackagePlus,
  Quote,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  Users,
} from 'lucide-react'

import Link from 'next/link'
import { LOW_STOCK } from '@/lib/productVariants'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata = {
  title: 'Dashboard | SINETERO Admin',
}

// A customer who abandons the Razorpay modal leaves an unpaid order behind
// (see cancelPendingRazorpayOrder in actions/checkout.ts) — it shouldn't
// count toward orders/revenue stats or show in "Recent Orders". COD orders
// have no "paid" concept, so they always count.
function isVisibleOrder(order) {
  if (order.payment_method === 'COD' || order.payment_method === 'Cash on Delivery') return true
  return order.payment_status === 'paid'
}

const QUICK_LINKS = [
  [PackagePlus, 'Add Product', '/admin/products/new'],
  [FolderPlus, 'Add Category', '/admin/categories/new'],
  [ImageIcon, 'Hero Section', '/admin/hero-slides'],
  [Quote, 'Testimonials', '/admin/testimonials'],
  [Tag, 'Coupons', '/admin/settings/coupons'],
  [Truck, 'Shipping', '/admin/settings/shipping'],
]

function Badge({ tone, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold capitalize ${tone}`}
    >
      {children || 'unknown'}
    </span>
  )
}

const statusTone = (order) =>
  statusBadgeStyles[order.order_status?.toLowerCase() || ''] ||
  'bg-gray-100 text-gray-700 border-gray-200'

const paymentTone = (order) =>
  order.payment_status?.toLowerCase() === 'paid'
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
    : 'bg-amber-50 text-amber-700 border-amber-200/80'

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

function emptyStats(loadError, errorMessage) {
  return {
    totalOrders: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    totalProducts: 0,
    recentOrders: [],
    attention: {},
    loadError,
    errorMessage,
  }
}

function formatOrderDate(value) {
  if (!value) return 'Unknown'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown'

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

async function getStats() {
  try {
    const admin = await requireAdmin()
    if (admin.ok === false) {
      return emptyStats(false)
    }
    const supabase = admin.adminClient

    const [ordersRes, customersRes, productsRes, recentOrdersRes] = await Promise.all([
      supabase
        .from('orders')
        .select('id, total_amount, order_status, payment_status, payment_method'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase
        .from('orders')
        .select(
          'id, order_number, total_amount, order_status, payment_status, payment_method, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    const queryErrors = [
      ordersRes.error,
      customersRes.error,
      productsRes.error,
      recentOrdersRes.error,
    ].filter(Boolean)

    if (queryErrors.length > 0) {
      console.error('Admin dashboard stats failed:', queryErrors)
      const isMissingTables = queryErrors.some(
        (e) => e?.code === 'PGRST205' || e?.message?.includes('schema cache')
      )
      const errorMsg = isMissingTables
        ? 'Database tables are not initialized in Supabase yet. Please execute sql/schema.sql in the Supabase SQL Editor.'
        : queryErrors[0]?.message || 'Dashboard stats are temporarily unavailable.'

      return emptyStats(true, errorMsg)
    }

    const visibleOrdersData = (ordersRes.data || []).filter(isVisibleOrder)
    const totalOrders = visibleOrdersData.length
    const totalRevenue = visibleOrdersData.reduce(
      (sum, order) => sum + (Number(order.total_amount) || 0),
      0
    )
    const totalCustomers = customersRes.count || 0
    const totalProducts = productsRes.count || 0
    const recentOrders = (recentOrdersRes.data || []).filter(isVisibleOrder).slice(0, 6)

    // Things waiting for the admin. A count that cannot be read is shown as a dash.
    const count = async (table, filter) => {
      const { count: total, error } = await filter(
        supabase.from(table).select('id', { count: 'exact', head: true })
      )
      if (error) console.error(`Dashboard count failed for ${table}:`, error)
      return error ? null : total || 0
    }
    const [inquiries, reviews, lowStock] = await Promise.all([
      count('contact_inquiries', (q) => q.eq('status', 'unread')),
      count('reviews', (q) => q.eq('is_approved', false)),
      count('product_variants', (q) => q.eq('is_active', true).lte('stock_quantity', LOW_STOCK)),
    ])
    const pending = visibleOrdersData.filter(
      (order) => order.order_status?.toLowerCase() === 'pending'
    ).length

    return {
      totalOrders,
      totalRevenue,
      totalCustomers,
      totalProducts,
      recentOrders,
      attention: { pending, inquiries, reviews, lowStock },
      loadError: false,
    }
  } catch (error) {
    console.error('Admin dashboard failed to load stats:', error)
    return emptyStats(true, error?.message || 'Unexpected error while loading dashboard stats.')
  }
}

const statusBadgeStyles = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200/80',
  processing: 'bg-sky-50 text-sky-700 border-sky-200/80',
  shipped: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200/80',
}

export default async function AdminDashboardPage() {
  const {
    totalOrders,
    totalRevenue,
    totalCustomers,
    totalProducts,
    recentOrders,
    attention,
    loadError,
    errorMessage,
  } = await getStats()

  const stats = [
    [IndianRupee, 'Total Revenue', money(totalRevenue), '/admin/orders'],
    [ShoppingCart, 'Total Orders', totalOrders.toLocaleString('en-IN'), '/admin/orders'],
    [Users, 'Customers', totalCustomers.toLocaleString('en-IN'), '/admin/customers'],
    [Package, 'Active Products', totalProducts.toLocaleString('en-IN'), '/admin/products'],
  ]

  const tasks = [
    [Hourglass, 'Pending orders', attention.pending, '/admin/orders?status=pending'],
    [MessageSquare, 'New inquiries', attention.inquiries, '/admin/inquiries'],
    [Star, 'Reviews to approve', attention.reviews, '/admin/reviews'],
    [AlertTriangle, 'Low stock sizes', attention.lowStock, '/admin/products?show=restock'],
  ]

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 sm:space-y-6">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-card sm:p-8">
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -right-14 h-56 w-56 rounded-full bg-gold/90"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-bright">{today}</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Overview
            </h1>
            <p className="mt-1.5 text-sm text-white/70">How your store is doing right now.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:mr-28">
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
            >
              <Package className="h-4 w-4" />
              Manage Products
            </Link>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-extrabold text-ink transition-colors hover:bg-white"
            >
              <ShoppingCart className="h-4 w-4" />
              View Orders
            </Link>
          </div>
        </div>
      </section>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300/70 bg-amber-50 p-5 text-sm text-amber-900"
        >
          <p className="font-bold">Dashboard stats unavailable</p>
          <p className="mt-0.5">{errorMessage || 'Check Supabase connection or permissions.'}</p>
        </div>
      )}

      {/* Totals */}
      <section className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {stats.map(([Icon, label, value, href]) => (
          <Link
            key={label}
            href={href}
            className="group flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-gold-bright hover:shadow-card sm:flex-row sm:items-center sm:gap-4 sm:p-5"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0C7] text-[#9A6400] transition-colors group-hover:bg-gold group-hover:text-ink sm:h-14 sm:w-14">
              <Icon className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block break-words font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                {value}
              </span>
              <span className="block text-xs font-semibold text-[#6B7073] sm:text-sm">{label}</span>
            </span>
          </Link>
        ))}
      </section>

      {/* Waiting for the admin */}
      <section>
        <h2 className="font-display text-lg font-extrabold text-ink">Needs attention</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {tasks.map(([Icon, label, value, href]) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 rounded-2xl border p-4 transition-colors hover:border-gold-bright ${
                value > 0 ? 'border-[#FDB714]/60 bg-[#FFF7E1]' : 'border-gray-200 bg-white'
              }`}
            >
              <Icon
                className={`h-6 w-6 shrink-0 ${value > 0 ? 'text-[#9A6400]' : 'text-[#9aa0a3]'}`}
              />
              <span className="min-w-0 flex-1 text-xs font-bold text-ink sm:text-sm">{label}</span>
              <span className="font-display text-xl font-extrabold text-ink">{value ?? '–'}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Recent orders */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-gold-bright">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink">Recent Orders</h2>
                <p className="text-xs text-[#6B7073]">The latest orders on your store</p>
              </div>
            </div>
            <Link
              href="/admin/orders"
              className="shrink-0 rounded-full bg-[#FFF0C7] px-4 py-2 text-xs font-bold text-[#7A4F00] transition-colors hover:bg-gold hover:text-ink"
            >
              View All
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-10 text-center">
              <ShoppingCart className="mx-auto h-10 w-10 text-[#9aa0a3]" />
              <p className="mt-3 font-bold text-ink">No orders yet</p>
              <p className="mt-1 text-sm text-[#6B7073]">Customer orders will appear here.</p>
            </div>
          ) : (
            <>
              {/* Phones */}
              <ul className="divide-y divide-gray-100 sm:hidden">
                {recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className="block px-4 py-3.5">
                      <span className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm font-bold text-ink">
                          #{order.order_number || order.id.slice(0, 8)}
                        </span>
                        <span className="shrink-0 text-sm font-extrabold text-ink">
                          {money(order.total_amount)}
                        </span>
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge tone={statusTone(order)}>{order.order_status}</Badge>
                        <Badge tone={paymentTone(order)}>{order.payment_status}</Badge>
                        <span className="ml-auto text-xs text-[#6B7073]">
                          {formatOrderDate(order.created_at)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Wider screens */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50">
                      {['Order ID', 'Amount', 'Order Status', 'Payment', 'Date'].map((heading) => (
                        <th
                          key={heading}
                          className="whitespace-nowrap px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#6B7073]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="transition-colors hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-bold">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="text-ink underline-offset-4 hover:text-[#9A6400] hover:underline"
                          >
                            #{order.order_number || order.id.slice(0, 8)}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-extrabold text-ink">
                          {money(order.total_amount)}
                        </td>
                        <td className="px-6 py-4">
                          <Badge tone={statusTone(order)}>{order.order_status}</Badge>
                        </td>
                        <td className="px-6 py-4">
                          <Badge tone={paymentTone(order)}>{order.payment_status}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-[#6B7073]">
                          {formatOrderDate(order.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Shortcuts */}
        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <h2 className="font-display text-lg font-extrabold text-ink">Quick actions</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2">
            {QUICK_LINKS.map(([Icon, label, href]) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-gray-200 p-4 text-center transition-colors hover:border-gold-bright hover:bg-[#FFF7E1]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-gold-bright">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-ink">{label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
