import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { fetchAll } from '@/lib/fetchAll'
import { OrdersTableManager } from './_components/OrdersTableManager'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Orders | SINETERO Admin',
}

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

// A customer who closes the online payment window leaves an unpaid order
// behind. Those are not real orders, so only COD and paid ones are shown.
const isPlaced = (order) =>
  ['COD', 'Cash on Delivery'].includes(order.payment_method) || order.payment_status === 'paid'

export default async function AdminOrdersPage({ searchParams }) {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')
  const params = await searchParams

  const orders = await fetchAll(() =>
    admin.adminClient
      .from('orders')
      .select(
        `
        id, order_number, created_at, total_amount, payment_method, payment_status,
        order_status, courier_name, tracking_number,
        profiles:user_id ( full_name, email, phone ),
        addresses:address_id ( full_name, phone, city, state ),
        order_items ( id, product_id, product_name, variant_name, quantity )
      `
      )
      .order('created_at', { ascending: false })
      .order('id')
  )
  if (orders.error) console.error('AdminOrdersPage orders error:', orders.error)

  const placed = (orders.data || []).filter(isPlaced)
  const productIds = [
    ...new Set(placed.flatMap((o) => o.order_items || []).map((i) => i.product_id)),
  ].filter(Boolean)

  const images = new Map()
  if (productIds.length) {
    const { data, error } = await admin.adminClient
      .from('products')
      .select('id, featured_image_url')
      .in('id', productIds)
    if (error) console.error('AdminOrdersPage images error:', error)
    for (const product of data || []) images.set(product.id, product.featured_image_url)
  }

  const list = placed.map((order) => ({
    ...order,
    order_items: (order.order_items || []).map((item) => ({
      ...item,
      image_url: images.get(item.product_id) || '',
    })),
  }))

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Orders</h1>
      {/* A read error must not look like an empty list. */}
      {orders.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the orders. Please refresh the page.
        </p>
      ) : (
        <OrdersTableManager
          initialOrders={list}
          initialStatus={STATUSES.includes(params?.status) ? params.status : 'all'}
          shiprocketReady={['SHIPROCKET_EMAIL', 'SHIPROCKET_PASSWORD', 'SHIPROCKET_PICKUP_LOCATION']
            // Only whether each value exists is checked here.
            .every((name) => Boolean(process.env[name]?.trim()))}
        />
      )}
    </div>
  )
}
