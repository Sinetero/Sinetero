import { STORE } from './store'
import {
  assignShiprocketAwb,
  createShiprocketOrder,
  getDefaultShiprocketParcel,
  getShiprocketConfig,
  getShiprocketOrderStatus,
  getShiprocketTrackingUrl,
  mapShiprocketStatusToOrderStatus,
  requestShiprocketPickup,
  trackShipmentByAwb,
} from '@/lib/shiprocket'
import { estimateParcelWeightKg } from '@/lib/shiprocket-constants'

function formatShiprocketOrderDate(value) {
  const date = new Date(value)
  const pad = (part) => String(part).padStart(2, '0')

  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    ' ',
    pad(date.getHours()),
    ':',
    pad(date.getMinutes()),
  ].join('')
}

function toNumber(value, fallback) {
  const numberValue = Number(value)
  if (!Number.isFinite(numberValue)) return fallback

  return numberValue
}

function normalizePhone(value) {
  return (value || '').replace(/\D/g, '').slice(-10)
}

function buildParcel(input) {
  const defaults = getDefaultShiprocketParcel()

  return {
    length: toNumber(input?.length, defaults.length),
    breadth: toNumber(input?.breadth, defaults.breadth),
    height: toNumber(input?.height, defaults.height),
    weight: toNumber(input?.weight, defaults.weight),
  }
}

function isPrepaidOrder(order) {
  const method = (order.payment_method || '').toLowerCase()
  return method.includes('prepaid') || method.includes('online')
}

function getPaymentMethodForShiprocket(order) {
  return isPrepaidOrder(order) ? 'Prepaid' : 'COD'
}

function buildShiprocketPayload(order, parcel, reference) {
  const config = getShiprocketConfig()
  const address = order.addresses
  const profile = order.profiles
  const phone = normalizePhone(address?.phone || profile?.phone)

  if (!address) {
    throw new Error('Order has no shipping address')
  }

  if (!phone || phone.length !== 10) {
    throw new Error('Customer phone must be a valid 10 digit number')
  }

  if (!order.order_items?.length) {
    throw new Error('Order has no items')
  }

  // For COD the courier collects what we send here, so it has to be the order
  // total (shipping, COD fee and coupon included), not the items subtotal.
  const isCod = !isPrepaidOrder(order)

  const payload = {
    order_id: reference || order.order_number,
    order_date: formatShiprocketOrderDate(order.created_at),
    pickup_location: config.pickupLocation,
    billing_customer_name: address.full_name || profile?.full_name || 'Customer',
    billing_last_name: '',
    billing_address: address.address_line_1,
    billing_address_2: address.address_line_2 || '',
    billing_city: address.city,
    billing_pincode: address.postal_code,
    billing_state: address.state,
    billing_country: address.country || STORE.country,
    billing_email: profile?.email || '',
    billing_phone: phone,
    shipping_is_billing: true,
    order_items: order.order_items.map((item) => ({
      name: item.product_name,
      sku: item.variant_id || item.product_id || item.id,
      units: Number(item.quantity),
      selling_price: Number(item.price_at_purchase),
      discount: 0,
      tax: 0,
      hsn: '',
    })),
    payment_method: getPaymentMethodForShiprocket(order),
    shipping_charges: isCod ? 0 : Number(order.shipping_cost || 0),
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: 0,
    sub_total: Number((isCod ? order.total_amount : order.subtotal) || 0),
    length: parcel.length,
    breadth: parcel.breadth,
    height: parcel.height,
    weight: parcel.weight,
  }

  if (config.channelId) {
    payload.channel_id = config.channelId
  }

  return payload
}

async function loadOrderForShiprocket(adminClient, orderId) {
  const { data: order, error } = await adminClient
    .from('orders')
    .select(
      `
      *,
      profiles:user_id (
        full_name,
        email,
        phone
      ),
      addresses:address_id (
        full_name,
        phone,
        address_line_1,
        address_line_2,
        city,
        state,
        postal_code,
        country
      ),
      order_items (*)
    `
    )
    .eq('id', orderId)
    .single()

  if (error || !order) {
    throw new Error(error?.message || 'Order not found')
  }

  return order
}

export async function createShiprocketShipmentForOrder(
  adminClient,
  orderId,
  parcelInput,
  reference
) {
  try {
    const order = await loadOrderForShiprocket(adminClient, orderId)

    if (order.shiprocket_shipment_id) {
      return { success: true }
    }

    if (isPrepaidOrder(order) && order.payment_status !== 'paid') {
      return { success: false, error: 'Prepaid orders must be paid before creating a shipment' }
    }

    // Weight: prefer what the admin typed (actual packed weight); otherwise
    // estimate per unit. Shiprocket rejects a zero/near-zero weight.
    let weight = Number(parcelInput?.weight) > 0 ? Number(parcelInput?.weight) : 0
    if (!weight) {
      const units = (order.order_items || []).reduce(
        (sum, item) => sum + Math.max(1, Number(item.quantity) || 1),
        0
      )
      weight = estimateParcelWeightKg(units)
    }
    weight = Math.max(0.1, Math.round(weight * 100) / 100)

    const parcel = buildParcel({ ...parcelInput, weight })
    const response = await createShiprocketOrder(
      buildShiprocketPayload(order, parcel, reference)
    )

    if (!response.order_id || !response.shipment_id) {
      return {
        success: false,
        error: response.message || 'Shiprocket did not return order and shipment IDs',
      }
    }

    const { error } = await adminClient
      .from('orders')
      .update({
        shiprocket_order_id: String(response.order_id),
        shiprocket_shipment_id: String(response.shipment_id),
        courier_name: 'Shiprocket',
        shipment_notes: `Shiprocket shipment created. Shipment ID: ${response.shipment_id}`,
      })
      .eq('id', orderId)

    if (error) return { success: false, error: error.message }

    return { success: true }
  } catch (error) {
    return { success: false, error: error.message || 'Failed to create Shiprocket shipment' }
  }
}

// The columns that belong to one booking, emptied before booking again.
const BOOKING_COLUMNS = [
  'shiprocket_order_id',
  'shiprocket_shipment_id',
  'shiprocket_awb_code',
  'shiprocket_courier_company_id',
  'shiprocket_pickup_token',
  'shiprocket_pickup_scheduled_date',
  'courier_name',
  'tracking_number',
  'tracking_url',
]
const STATE_COLUMNS = ['order_status', 'shipped_at', 'delivered_at', 'cancelled_at']

// Books an order again after its Shiprocket booking was cancelled.
export async function reshipShiprocketShipmentForOrder(adminClient, orderId, parcelInput) {
  try {
    const { data: order, error } = await adminClient
      .from('orders')
      .select(['order_number', 'payment_status', ...BOOKING_COLUMNS, ...STATE_COLUMNS].join(', '))
      .eq('id', orderId)
      .single()

    if (error || !order) return { success: false, error: 'Order not found' }
    if (!order.shiprocket_order_id) {
      return { success: false, error: 'This order has not been sent to Shiprocket yet' }
    }
    if (order.payment_status === 'refunded') {
      return { success: false, error: 'This order was refunded, so it cannot be shipped again' }
    }

    // Ask Shiprocket itself, so a live booking can never be doubled.
    const live = await getShiprocketOrderStatus(order.shiprocket_order_id)
    if (!/^cancell?ed/i.test(live.currentStatus || '')) {
      return {
        success: false,
        error: `Shiprocket shows this order as ${live.currentStatus || 'unknown'}. Only a cancelled booking can be sent again.`,
      }
    }

    const previous = Object.fromEntries(
      [...BOOKING_COLUMNS, ...STATE_COLUMNS].map((column) => [column, order[column]])
    )
    const cleared = Object.fromEntries(
      [...BOOKING_COLUMNS, ...STATE_COLUMNS].map((column) => [column, null])
    )
    cleared.order_status = 'processing'

    // Only one request can claim the old booking, so a double click books once.
    const { data: claimed, error: claimError } = await adminClient
      .from('orders')
      .update(cleared)
      .eq('id', orderId)
      .eq('shiprocket_order_id', order.shiprocket_order_id)
      .select('id')
      .maybeSingle()
    if (claimError) return { success: false, error: claimError.message }
    if (!claimed) return { success: false, error: 'This order is already being sent again' }

    // Shiprocket will not take a cancelled order's number a second time.
    const reference = `${order.order_number}-R${Date.now().toString(36).slice(-4).toUpperCase()}`
    const result = await createShiprocketShipmentForOrder(
      adminClient,
      orderId,
      parcelInput,
      reference
    )
    if (!result.success) {
      await adminClient.from('orders').update(previous).eq('id', orderId)
    }
    return result
  } catch (error) {
    return { success: false, error: error.message || 'Failed to send the order again' }
  }
}

export async function assignShiprocketAwbForOrder(adminClient, orderId, courierIdInput) {
  try {
    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .select('shiprocket_shipment_id, shiprocket_awb_code')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return { success: false, error: orderError?.message || 'Order not found' }
    }

    if (!order.shiprocket_shipment_id) {
      return { success: false, error: 'Create the Shiprocket shipment before assigning AWB' }
    }

    if (order.shiprocket_awb_code) {
      return { success: true }
    }

    const envCourierId = process.env.SHIPROCKET_DEFAULT_COURIER_ID?.trim()
    const courierId = Number(courierIdInput || envCourierId || 0) || undefined
    const response = await assignShiprocketAwb(Number(order.shiprocket_shipment_id), courierId)
    const data = response.response?.data
    const awbCode = data?.awb_code

    if (!awbCode) {
      return { success: false, error: response.message || 'Shiprocket did not return an AWB code' }
    }

    const { error } = await adminClient
      .from('orders')
      .update({
        shiprocket_awb_code: awbCode,
        shiprocket_courier_company_id: data?.courier_company_id
          ? String(data.courier_company_id)
          : null,
        courier_name: data?.courier_name || 'Shiprocket',
        tracking_number: awbCode,
        tracking_url: getShiprocketTrackingUrl(awbCode),
        order_status: 'processing',
        shipment_notes: `Shiprocket AWB assigned. AWB: ${awbCode}`,
      })
      .eq('id', orderId)

    if (error) return { success: false, error: error.message }

    return { success: true }
  } catch (error) {
    return { success: false, error: error.message || 'Failed to assign Shiprocket AWB' }
  }
}

export async function scheduleShiprocketPickupForOrderWithClient(adminClient, orderId) {
  try {
    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .select('shiprocket_shipment_id, shiprocket_awb_code')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return { success: false, error: orderError?.message || 'Order not found' }
    }

    if (!order.shiprocket_shipment_id) {
      return { success: false, error: 'Create the Shiprocket shipment before scheduling pickup' }
    }

    if (!order.shiprocket_awb_code) {
      return { success: false, error: 'Assign AWB before scheduling pickup' }
    }

    const response = await requestShiprocketPickup(Number(order.shiprocket_shipment_id))
    if (response.pickup_status !== 1) {
      return { success: false, error: response.message || 'Shiprocket pickup was not scheduled' }
    }

    const pickupDate = response.response?.pickup_scheduled_date || null
    const pickupToken = response.response?.pickup_token_number || null
    const { error } = await adminClient
      .from('orders')
      .update({
        shiprocket_pickup_token: pickupToken,
        shiprocket_pickup_scheduled_date: pickupDate,
        shipment_notes:
          pickupToken || pickupDate
            ? `Shiprocket pickup scheduled. ${pickupToken || ''} ${pickupDate || ''}`.trim()
            : 'Shiprocket pickup scheduled.',
      })
      .eq('id', orderId)

    if (error) return { success: false, error: error.message }

    return { success: true }
  } catch (error) {
    return { success: false, error: error.message || 'Failed to schedule Shiprocket pickup' }
  }
}

export async function createShiprocketShipmentAndAssignAwbForOrder(adminClient, orderId) {
  const shipmentResult = await createShiprocketShipmentForOrder(adminClient, orderId)
  if (!shipmentResult.success) {
    return shipmentResult
  }

  return assignShiprocketAwbForOrder(adminClient, orderId)
}

export async function tryCreateShiprocketShipmentAndAssignAwbForOrder(adminClient, orderId) {
  const result = await createShiprocketShipmentAndAssignAwbForOrder(adminClient, orderId)

  if (!result.success) {
    console.error('Failed to automate Shiprocket shipment and AWB', {
      orderId,
      error: result.error,
    })
  }

  return result
}

const FINAL_ORDER_STATUSES = new Set(['delivered', 'cancelled'])

// Turns a Shiprocket shipment status into the orders-table update it implies.
// Shared by the webhook (push) and the admin sync (pull). Webhooks can arrive
// out of order or be retried, so an order already delivered/cancelled is never
// pulled back to "shipped".
export function buildShiprocketStatusUpdate(currentOrderStatus, shiprocketStatus) {
  const update = {}
  if (shiprocketStatus) update.shipment_notes = `Shiprocket status: ${shiprocketStatus}`

  const mappedStatus = mapShiprocketStatusToOrderStatus(shiprocketStatus)
  if (mappedStatus && mappedStatus !== currentOrderStatus) {
    const isRegression = FINAL_ORDER_STATUSES.has(currentOrderStatus) && mappedStatus === 'shipped'
    if (!isRegression) {
      const now = new Date().toISOString()
      update.order_status = mappedStatus
      if (mappedStatus === 'shipped') update.shipped_at = now
      if (mappedStatus === 'delivered') update.delivered_at = now
      if (mappedStatus === 'cancelled') update.cancelled_at = now
    }
  }

  return { update, mappedStatus }
}

// Fetches this order's live status from Shiprocket and writes it to the DB.
// Works at every stage: with an AWB it pulls full tracking (location + scan
// timeline); without one it asks Shiprocket for the order itself, and if a
// courier was picked in Shiprocket's dashboard it discovers and saves the AWB.
export async function syncOrderFromShiprocket(adminClient, orderId) {
  try {
    const { data: order, error } = await adminClient
      .from('orders')
      .select('id, order_status, shiprocket_order_id, shiprocket_awb_code')
      .eq('id', orderId)
      .single()

    if (error || !order) return { success: false, error: error?.message || 'Order not found' }
    if (!order.shiprocket_order_id && !order.shiprocket_awb_code) {
      return { success: false, error: 'This order has not been sent to Shiprocket yet' }
    }

    let awbCode = order.shiprocket_awb_code || null
    let currentStatus = null
    let courierName = null
    let currentLocation = null
    let scans = []

    if (!awbCode) {
      const found = await getShiprocketOrderStatus(order.shiprocket_order_id)
      currentStatus = found.currentStatus
      courierName = found.courierName
      awbCode = found.awbCode
    }

    if (awbCode) {
      const tracked = await trackShipmentByAwb(awbCode)
      if (tracked.currentStatus) currentStatus = tracked.currentStatus
      if (tracked.courierName) courierName = tracked.courierName
      currentLocation = tracked.currentLocation
      scans = tracked.scans
    }

    const { update } = buildShiprocketStatusUpdate(order.order_status, currentStatus)
    if (courierName) update.courier_name = courierName
    if (awbCode && !order.shiprocket_awb_code) {
      update.shiprocket_awb_code = awbCode
      update.tracking_number = awbCode
      update.tracking_url = getShiprocketTrackingUrl(awbCode)
    }
    update.updated_at = new Date().toISOString()

    const { error: updateError } = await adminClient
      .from('orders')
      .update(update)
      .eq('id', order.id)
    if (updateError) return { success: false, error: updateError.message }

    return {
      success: true,
      shiprocketStatus: currentStatus,
      courierName,
      currentLocation,
      scans,
    }
  } catch (err) {
    return { success: false, error: err.message || 'Failed to sync status from Shiprocket' }
  }
}

const AUTO_SYNC_GAP_MS = 5 * 60 * 1000
const AUTO_SYNC_TIME_BUDGET_MS = 8000

// Runs when an order list opens: refreshes shipments still on their way that
// have not been updated recently. Pass userId to limit it to one customer.
// Returns how many orders changed, so the page knows whether to reload.
export async function syncOpenShipments(adminClient, { userId } = {}) {
  const columns = 'id, order_status, shiprocket_awb_code, courier_name'
  let query = adminClient
    .from('orders')
    .select(columns)
    .or('shiprocket_awb_code.not.is.null,shiprocket_order_id.not.is.null')
    .not('order_status', 'in', '(delivered,cancelled)')
    .lt('updated_at', new Date(Date.now() - AUTO_SYNC_GAP_MS).toISOString())
    .order('updated_at', { ascending: true })
    .limit(userId ? 10 : 25)
  if (userId) query = query.eq('user_id', userId)

  const { data: orders, error } = await query
  if (error) throw new Error(error.message)

  const startedAt = Date.now()
  let changed = 0
  for (const before of orders || []) {
    if (Date.now() - startedAt > AUTO_SYNC_TIME_BUDGET_MS) break

    const result = await syncOrderFromShiprocket(adminClient, before.id)
    if (!result.success) {
      console.error('Shiprocket auto-sync failed', { orderId: before.id, error: result.error })
      continue
    }

    const { data: after } = await adminClient
      .from('orders')
      .select(columns)
      .eq('id', before.id)
      .maybeSingle()
    if (
      after &&
      ['order_status', 'shiprocket_awb_code', 'courier_name'].some(
        (key) => after[key] !== before[key]
      )
    ) {
      changed++
    }
  }

  return { changed }
}
