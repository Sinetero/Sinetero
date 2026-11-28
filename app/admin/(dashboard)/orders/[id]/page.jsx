import { notFound, redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { OrderDetail } from '../_components/OrderDetail'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Order Details | SINETERO Admin',
}

export default async function AdminOrderDetailsPage({ params }) {
  const { id } = await params
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: order, error } = await admin.adminClient
    .from('orders')
    .select(
      `
      *,
      profiles:user_id ( full_name, email, phone ),
      addresses:address_id (
        full_name, phone, alternate_phone, address_line_1, address_line_2,
        city, state, postal_code
      ),
      order_items (*)
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (error) console.error('AdminOrderDetailsPage error:', error)
  if (!order) notFound()

  // Pictures and links for the items
  const productIds = [...new Set((order.order_items || []).map((i) => i.product_id))].filter(
    Boolean
  )
  const products = new Map()
  if (productIds.length) {
    const result = await admin.adminClient
      .from('products')
      .select('id, slug, is_active, featured_image_url, product_images ( image_url )')
      .in('id', productIds)
    if (result.error) console.error('AdminOrderDetailsPage products error:', result.error)
    for (const product of result.data || []) products.set(product.id, product)
  }

  const items = (order.order_items || []).map((item) => {
    const product = products.get(item.product_id)
    return {
      ...item,
      image_url: product?.featured_image_url || product?.product_images?.[0]?.image_url || '',
      link: product?.is_active ? `/shop/${product.slug || product.id}` : '',
    }
  })

  return (
    <div className="w-full animate-fade-in">
      <OrderDetail
        order={{ ...order, order_items: items }}
        shiprocketReady={['SHIPROCKET_EMAIL', 'SHIPROCKET_PASSWORD', 'SHIPROCKET_PICKUP_LOCATION']
          // Only whether each value exists is checked here.
          .every((name) => Boolean(process.env[name]?.trim()))}
      />
    </div>
  )
}
