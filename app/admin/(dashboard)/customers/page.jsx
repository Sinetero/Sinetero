import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { fetchAll } from '@/lib/fetchAll'
import CustomerList from './_components/CustomerList'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Customers | SINETERO Admin',
}

// Online orders that were never paid are not real orders.
const isPlaced = (order) =>
  ['COD', 'Cash on Delivery'].includes(order.payment_method) || order.payment_status === 'paid'

const byUser = (rows) => {
  const map = new Map()
  for (const row of rows || []) {
    if (!map.has(row.user_id)) map.set(row.user_id, [])
    map.get(row.user_id).push(row)
  }
  return map
}

export default async function CustomersPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')
  const db = admin.adminClient

  const [profiles, orders, addresses, subscribers] = await Promise.all([
    fetchAll(() =>
      db
        .from('profiles')
        .select('id, email, full_name, phone, is_active, created_at')
        .eq('role', 'customer')
        .order('created_at', { ascending: false })
        .order('id')
    ),
    fetchAll(() =>
      db
        .from('orders')
        .select(
          'id, user_id, order_number, total_amount, payment_method, payment_status, order_status, created_at'
        )
        .order('created_at', { ascending: false })
        .order('id')
    ),
    fetchAll(() =>
      db
        .from('addresses')
        .select(
          'id, user_id, full_name, phone, address_line_1, address_line_2, city, state, postal_code, is_default, created_at'
        )
        .eq('is_archived', false)
        .order('is_default', { ascending: false })
        .order('id')
    ),
    fetchAll(() => db.from('newsletter_subscriptions').select('id, email').order('id')),
  ])
  for (const result of [profiles, orders, addresses, subscribers]) {
    if (result.error) console.error('CustomersPage error:', result.error)
  }

  const ordersOf = byUser(orders.data?.filter(isPlaced))
  const addressesOf = byUser(addresses.data)
  const subscribed = new Set((subscribers.data || []).map((s) => s.email.toLowerCase()))

  const customers = (profiles.data || []).map((profile) => {
    const own = ordersOf.get(profile.id) || []
    return {
      id: profile.id,
      name: profile.full_name?.trim() || profile.email.split('@')[0],
      email: profile.email,
      phone: profile.phone || addressesOf.get(profile.id)?.[0]?.phone || '',
      active: profile.is_active !== false,
      joined: profile.created_at,
      subscriber: subscribed.has(profile.email.toLowerCase()),
      orderCount: own.length,
      // Cancelled orders are not counted in the amount.
      orderValue: own
        .filter((o) => o.order_status !== 'cancelled')
        .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0),
      lastOrder: own[0]?.created_at || null,
      recentOrders: own.slice(0, 5),
      addresses: addressesOf.get(profile.id) || [],
    }
  })

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Customers</h1>
      {/* A read error must not look like an empty list. */}
      {profiles.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the customers. Please refresh the page.
        </p>
      ) : (
        <CustomerList initialCustomers={customers} ordersKnown={!orders.error} />
      )}
    </div>
  )
}
