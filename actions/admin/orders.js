'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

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

export async function updateDeliveryTracking(orderId, fields) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  if (!isId(orderId)) return INVALID

  // Trimmed text within a sensible length, or nothing.
  const text = (value, max) => (typeof value === 'string' && value.trim().slice(0, max)) || null
  const trackingUrl = text(fields?.tracking_url, 500)
  if (trackingUrl && !trackingUrl.startsWith('https://') && !trackingUrl.startsWith('http://')) {
    return { success: false, error: 'Tracking URL must start with http:// or https://' }
  }

  const { error } = await admin.adminClient
    .from('orders')
    .update({
      courier_name: text(fields?.courier_name, 80),
      tracking_number: text(fields?.tracking_number, 80),
      tracking_url: trackingUrl,
      shipment_notes: text(fields?.shipment_notes, 1000),
    })
    .eq('id', orderId)

  if (error) return failed(error)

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
