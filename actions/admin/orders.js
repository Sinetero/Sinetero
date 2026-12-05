'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { cleanAddress } from '@/lib/addressValidation'
import { STORE } from '@/lib/store'

const ORDER_STATUSES = new Set(['pending', 'processing', 'shipped', 'delivered', 'cancelled'])
const PAYMENT_STATUSES = new Set(['pending', 'paid', 'failed', 'refunded'])
const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 100
const INVALID = { success: false, error: 'Order not found.' }

// The database message stays in the server log.
function failed(error) {
  console.error('Order update error:', error)
  return { success: false, error: 'Could not update the order. Please try again.' }
}

function revalidateOrderPaths(orderId) {
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/profile')
}

export async function updateOrderStatus(orderId, status) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(orderId)) return INVALID
  if (!ORDER_STATUSES.has(status)) return { success: false, error: 'Invalid order status' }

  const adminClient = admin.adminClient

  const updateData = { order_status: status }

  // Set timestamps based on new status
  if (status === 'shipped') {
    updateData.shipped_at = new Date().toISOString()
    updateData.delivered_at = null
    updateData.cancelled_at = null
  }
  if (status === 'delivered') {
    updateData.delivered_at = new Date().toISOString()
    updateData.cancelled_at = null
  }
  if (status === 'cancelled') {
    updateData.cancelled_at = new Date().toISOString()
  }
  if (status === 'pending' || status === 'processing') {
    updateData.shipped_at = null
    updateData.delivered_at = null
    updateData.cancelled_at = null
  }

  const { error } = await adminClient.from('orders').update(updateData).eq('id', orderId)

  if (error) return failed(error)

  revalidateOrderPaths(orderId)
  return { success: true }
}

export async function updatePaymentStatus(orderId, status) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(orderId)) return INVALID
  if (!PAYMENT_STATUSES.has(status)) return { success: false, error: 'Invalid payment status' }

  const adminClient = admin.adminClient

  const updateData = { payment_status: status }

  // Set timestamps based on new status
  if (status === 'paid') updateData.paid_at = new Date().toISOString()

  const { error } = await adminClient.from('orders').update(updateData).eq('id', orderId)

  if (error) return failed(error)

  revalidateOrderPaths(orderId)
  return { success: true }
}

// Corrects an order's shipping address. A booking already made with Shiprocket
// keeps the old one.
export async function updateOrderAddress(orderId, input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(orderId)) return INVALID

  const cleaned = cleanAddress(input)
  if (cleaned.error) return { success: false, error: cleaned.error }
  const { address } = cleaned
  const fields = {
    full_name: address.fullName,
    phone: address.phone,
    alternate_phone: address.alternatePhone || null,
    address_line_1: address.street,
    address_line_2:
      String(input?.street2 ?? '')
        .trim()
        .slice(0, 150) || null,
    city: address.city,
    state: address.state,
    postal_code: address.zipCode,
  }

  const adminClient = admin.adminClient
  const { data: order, error: orderError } = await adminClient
    .from('orders')
    .select('id, user_id, address_id, order_status')
    .eq('id', orderId)
    .maybeSingle()
  if (orderError) return failed(orderError)
  if (!order) return INVALID
  if (order.order_status === 'delivered') {
    return { success: false, error: "A delivered order's address cannot be changed." }
  }
  if (!order.user_id) {
    return { success: false, error: 'This customer account no longer exists.' }
  }

  // Change the saved row only if no other order uses it; otherwise this order
  // gets its own copy so the others keep their address.
  let onlyThisOrder = false
  if (order.address_id) {
    const { count, error } = await adminClient
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('address_id', order.address_id)
      .neq('id', orderId)
    if (error) return failed(error)
    onlyThisOrder = count === 0
  }

  if (onlyThisOrder) {
    const { error } = await adminClient.from('addresses').update(fields).eq('id', order.address_id)
    if (error) return failed(error)
  } else {
    const { data: created, error } = await adminClient
      .from('addresses')
      .insert({
        ...fields,
        user_id: order.user_id,
        country: STORE.country,
        is_default: false,
        // For this order only, not another entry in the customer's address book.
        is_archived: true,
      })
      .select('id')
      .single()
    if (error) return failed(error)
    const { error: linkError } = await adminClient
      .from('orders')
      .update({ address_id: created.id })
      .eq('id', orderId)
    if (linkError) return failed(linkError)
  }

  revalidateOrderPaths(orderId)
  return { success: true }
}

export async function deleteOrder(orderId) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(orderId)) return INVALID

  const { error } = await admin.adminClient.from('orders').delete().eq('id', orderId)

  if (error) return failed(error)

  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/profile')
  return { success: true }
}
