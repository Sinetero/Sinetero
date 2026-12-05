'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'
import { STORE, roundMoney } from '@/lib/store'
import { cleanAddress } from '@/lib/addressValidation'
import { trySendOrderConfirmationEmail } from '@/lib/orderConfirmationEmail'
import {
  createRazorpayOrder,
  fetchRazorpayOrder,
  getRazorpayKeyId,
  isRazorpayEnabled,
  verifyRazorpayPaymentSignature,
} from '@/lib/razorpay'
import { processRazorpayPayment } from '@/lib/razorpayFulfillment'
import { couponProblem } from '@/lib/coupons'
import { saveAddressChange } from '@/lib/savedAddresses'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// Short enough to read out, random enough not to be guessed. No 0/O or 1/I/L.
const ORDER_CODE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

function newOrderNumber() {
  let code = ''
  for (let i = 0; i < 8; i++) code += ORDER_CODE_CHARS[crypto.randomInt(ORDER_CODE_CHARS.length)]
  return `SN-${code}`
}

function validQuantity(value) {
  const quantity = Number(value)
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null
  return quantity
}

async function getShippingSettings(supabase) {
  const { data } = await supabase
    .from('settings')
    .select('shipping')
    .eq('id', 'site_settings')
    .single()

  return (
    data?.shipping || {
      flat_rate: 99,
      free_threshold: 1999,
      cod_charge: 50,
      online_discount: 0,
    }
  )
}

async function resolveOrderItems(supabase, cartItems) {
  if (!cartItems.length) {
    return { error: 'Your cart is empty.', items: [], subtotal: 0 }
  }

  // 1. Validate initial cart item shape & quantities
  for (const item of cartItems) {
    const quantity = validQuantity(item.quantity)
    if (!item.id || !quantity) {
      return { error: 'Invalid cart item quantity.', items: [], subtotal: 0 }
    }
  }

  // 2. Collect direct variant IDs that match UUID pattern
  const directVariantIds = new Set()
  for (const item of cartItems) {
    if (item.variant_id && UUID_PATTERN.test(item.variant_id)) {
      directVariantIds.add(item.variant_id)
    }
  }

  // 3. Batched direct variant query
  const variantsById = new Map()
  if (directVariantIds.size > 0) {
    const { data: directVariants, error: directError } = await supabase
      .from('product_variants')
      .select('id, product_id, variant_name, price, stock_quantity, is_active')
      .in('id', Array.from(directVariantIds))

    if (directError) throw new Error(directError.message)
    if (directVariants) {
      for (const v of directVariants) {
        variantsById.set(v.id, v)
      }
    }
  }

  // 4. Determine items requiring fallback variant query by product_id
  const fallbackProductIds = new Set()
  for (const item of cartItems) {
    const hasDirect =
      item.variant_id && UUID_PATTERN.test(item.variant_id) && variantsById.has(item.variant_id)
    if (!hasDirect) {
      fallbackProductIds.add(item.id)
    }
  }

  // 5. Batched fallback variant query
  const fallbackVariantByProductId = new Map()
  if (fallbackProductIds.size > 0) {
    const { data: fallbackVariants, error: fallbackError } = await supabase
      .from('product_variants')
      .select('id, product_id, variant_name, price, stock_quantity, is_active')
      .in('product_id', Array.from(fallbackProductIds))
      .eq('is_active', true)

    if (fallbackError) throw new Error(fallbackError.message)
    if (fallbackVariants) {
      const groupedByProduct = new Map()
      for (const v of fallbackVariants) {
        const list = groupedByProduct.get(v.product_id) || []
        list.push(v)
        groupedByProduct.set(v.product_id, list)
      }

      for (const [productId, list] of groupedByProduct.entries()) {
        list.sort((a, b) => Number(a.price) - Number(b.price))
        fallbackVariantByProductId.set(productId, list[0])
      }
    }
  }

  // 6. Map variants for all items and collect product IDs
  const resolvedVariants = []
  const productIds = new Set()

  for (const item of cartItems) {
    const quantity = validQuantity(item.quantity)
    const variant =
      (item.variant_id &&
        UUID_PATTERN.test(item.variant_id) &&
        variantsById.get(item.variant_id)) ||
      fallbackVariantByProductId.get(item.id)

    if (!variant || !variant.is_active) {
      return {
        error: 'One or more selected variants are no longer available.',
        items: [],
        subtotal: 0,
      }
    }

    if (Number(variant.stock_quantity) < quantity) {
      return {
        error: `${variant.variant_name || 'Selected variant'} does not have enough stock.`,
        items: [],
        subtotal: 0,
      }
    }

    resolvedVariants.push({ item, quantity, variant })
    productIds.add(variant.product_id)
  }

  // 7. Batched product query
  const productsById = new Map()
  if (productIds.size > 0) {
    const { data: products, error: productError } = await supabase
      .from('products')
      .select('id, name, is_active')
      .in('id', Array.from(productIds))

    if (productError) throw new Error(productError.message)
    if (products) {
      for (const p of products) {
        productsById.set(p.id, p)
      }
    }
  }

  // 8. Group variants, validate products and cumulative stock
  const grouped = new Map()

  for (const { quantity, variant } of resolvedVariants) {
    const product = productsById.get(variant.product_id)
    if (!product || !product.is_active) {
      return { error: 'One or more products are no longer available.', items: [], subtotal: 0 }
    }

    const price = Number(variant.price)
    const existing = grouped.get(variant.id)
    const nextQuantity = (existing?.quantity || 0) + quantity
    if (Number(variant.stock_quantity) < nextQuantity) {
      return { error: `${product.name} does not have enough stock.`, items: [], subtotal: 0 }
    }

    grouped.set(variant.id, {
      product_id: product.id,
      variant_id: variant.id,
      product_name: product.name,
      variant_name: variant.variant_name || 'Default',
      price_at_purchase: price,
      quantity: nextQuantity,
      line_total: roundMoney(price * nextQuantity),
    })
  }

  const items = Array.from(grouped.values())
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.line_total, 0))
  return { error: null, items, subtotal }
}

async function calculateCouponDiscount(supabase, couponCode, subtotal) {
  const normalizedCode = couponCode?.trim().toUpperCase()
  if (!normalizedCode) return { discount: 0, couponId: null, error: null }

  const { data: coupon } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', normalizedCode)
    .eq('is_active', true)
    .maybeSingle()

  // Same rules as the coupon box: on, started, not ended, uses left, minimum met.
  const problem = couponProblem(coupon, subtotal)
  if (problem) return { discount: 0, couponId: null, error: problem }

  const rawDiscount =
    coupon.type === 'percentage'
      ? roundMoney((subtotal * Number(coupon.value)) / 100)
      : Number(coupon.value)
  const maxDiscount = coupon.max_discount ? Number(coupon.max_discount) : rawDiscount
  return {
    discount: Math.min(rawDiscount, maxDiscount, subtotal),
    couponId: coupon.id,
    error: null,
  }
}

async function decrementOrderStockOnce(supabase, orderId) {
  const { error } = await supabase.rpc('decrement_order_stock_once', {
    order_id_input: orderId,
  })

  if (error) throw new Error(error.message)
}

async function calculateResolvedTotals(supabase, resolved, paymentMethod = 'COD', couponCode) {
  const shippingSettings = await getShippingSettings(supabase)
  const flatRate = Number(shippingSettings.flat_rate ?? 99)
  const freeThreshold = Number(shippingSettings.free_threshold ?? 1999)
  const codCharge = Number(shippingSettings.cod_charge ?? 50)
  const coupon = await calculateCouponDiscount(supabase, couponCode, resolved.subtotal)
  if (coupon.error) return { error: coupon.error }

  const shipping_cost = resolved.subtotal >= freeThreshold ? 0 : flatRate
  // The method comes from the browser: only an exact Razorpay choice is online,
  // so any other value is priced (and later saved) as Cash on Delivery.
  const isOnline = paymentMethod === 'RAZORPAY'
  const cod_cost = isOnline ? 0 : codCharge
  const onlineDiscountPercent = Math.min(
    100,
    Math.max(0, Number(shippingSettings.online_discount ?? 0))
  )
  const online_discount_amount = isOnline
    ? roundMoney((resolved.subtotal * onlineDiscountPercent) / 100)
    : 0
  const total_amount = roundMoney(Math.max(0, resolved.subtotal + shipping_cost + cod_cost - coupon.discount - online_discount_amount))

  return {
    error: null,
    couponId: coupon.couponId,
    subtotal: resolved.subtotal,
    shipping_cost,
    cod_cost,
    coupon_discount: coupon.discount,
    online_discount_amount,
    total_amount,
  }
}

export async function calculateCheckoutTotals(
  cartItemsFromFrontend,
  paymentMethod = 'COD',
  couponCode
) {
  const adminSupabase = createAdminClient()
  const resolved = await resolveOrderItems(adminSupabase, cartItemsFromFrontend || [])
  if (resolved.error) return { success: false, error: resolved.error }

  const totals = await calculateResolvedTotals(adminSupabase, resolved, paymentMethod, couponCode)
  if (totals.error) return { success: false, error: totals.error }

  return {
    success: true,
    subtotal: totals.subtotal,
    shipping_cost: totals.shipping_cost,
    cod_cost: totals.cod_cost,
    coupon_discount: totals.coupon_discount,
    online_discount_amount: totals.online_discount_amount,
    total_amount: totals.total_amount,
  }
}

export async function createOrder(
  addressId,
  paymentMethod = 'COD',
  cartItemsFromFrontend,
  couponCode
) {
  const userSupabase = await createClient()
  const adminSupabase = createAdminClient()
  const {
    data: { user },
  } = await userSupabase.auth.getUser()
  if (!user) return { success: false, error: 'Unauthorized' }

  // A suspended account cannot order, even if it is still logged in.
  const { data: account, error: accountError } = await adminSupabase
    .from('profiles')
    .select('is_active')
    .eq('id', user.id)
    .maybeSingle()
  if (accountError) {
    console.error('createOrder account error:', accountError)
    return { success: false, error: 'Could not place the order. Please try again.' }
  }
  if (account?.is_active === false) {
    return { success: false, error: 'This account has been disabled. Please contact support.' }
  }

  const { data: address } = await adminSupabase
    .from('addresses')
    .select('id, full_name, phone')
    .eq('id', addressId)
    .eq('user_id', user.id)
    .single()

  if (!address) return { success: false, error: 'Invalid shipping address' }

  const resolved = await resolveOrderItems(adminSupabase, cartItemsFromFrontend || [])
  if (resolved.error) return { success: false, error: resolved.error }

  const totals = await calculateResolvedTotals(adminSupabase, resolved, paymentMethod, couponCode)
  if (totals.error) return { success: false, error: totals.error }

  const order_number = newOrderNumber()
  const isRazorpay = paymentMethod === 'RAZORPAY'
  if (isRazorpay && !isRazorpayEnabled()) {
    return {
      success: false,
      error: 'Online payments are not configured yet. Please choose Cash on Delivery.',
    }
  }
  const actualPaymentMethod = isRazorpay ? 'Online Payment (Razorpay)' : 'Cash on Delivery'

  const { data: order, error: orderError } = await adminSupabase
    .from('orders')
    .insert([
      {
        order_number,
        user_id: user.id,
        address_id: addressId,
        subtotal: totals.subtotal,
        shipping_cost: totals.shipping_cost,
        total_amount: totals.total_amount,
        payment_status: 'pending',
        order_status: 'pending',
        payment_method: actualPaymentMethod,
      },
    ])
    .select('id, order_number')
    .single()

  if (orderError || !order) {
    return { success: false, error: orderError?.message || 'Failed to create order' }
  }

  const { error: itemsError } = await adminSupabase
    .from('order_items')
    .insert(resolved.items.map((item) => ({ ...item, order_id: order.id })))

  if (itemsError) {
    await adminSupabase.from('orders').delete().eq('id', order.id)
    return { success: false, error: 'Failed to create order items' }
  }

  // Razorpay: create the gateway order before touching coupons, so a gateway
  // failure leaves nothing behind (no orphan order, no burnt coupon use).
  let razorpayOrder = null
  if (isRazorpay) {
    try {
      razorpayOrder = await createRazorpayOrder({
        amountPaise: Math.round(totals.total_amount * 100),
        receipt: order.order_number,
        notes: { internal_order_id: order.id, order_number: order.order_number },
      })

      const { error: linkError } = await adminSupabase
        .from('orders')
        .update({ razorpay_order_id: razorpayOrder.id })
        .eq('id', order.id)
      if (linkError) throw new Error(linkError.message)
    } catch (error) {
      console.error('Razorpay order creation failed:', error)
      await adminSupabase.from('orders').delete().eq('id', order.id)
      return { success: false, error: 'Failed to start online payment. Please try again.' }
    }
  }

  if (totals.couponId) {
    const { data: currentCoupon } = await adminSupabase
      .from('coupons')
      .select('used_count')
      .eq('id', totals.couponId)
      .single()

    await adminSupabase
      .from('coupons')
      .update({ used_count: Number(currentCoupon?.used_count || 0) + 1 })
      .eq('id', totals.couponId)
  }

  if (isRazorpay && razorpayOrder) {
    // Stock, cart and confirmation email are handled by lib/orderPayment.ts
    // once the payment is verified (browser verify call or Razorpay webhook).
    return {
      success: true,
      isRazorpay: true,
      razorpay: {
        keyId: getRazorpayKeyId(),
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: address.full_name || '',
        email: user.email || '',
        contact: address.phone || '',
      },
      order_number: order.order_number,
      orderId: order.id,
      totalAmount: totals.total_amount,
    }
  }

  try {
    await decrementOrderStockOnce(adminSupabase, order.id)
  } catch (error) {
    await adminSupabase.from('orders').update({ order_status: 'cancelled' }).eq('id', order.id)
    return { success: false, error: error.message || 'Failed to update stock.' }
  }

  await adminSupabase.from('cart_items').delete().eq('user_id', user.id)

  await trySendOrderConfirmationEmail(adminSupabase, order.id)

  revalidatePath('/cart')
  revalidatePath('/checkout')
  revalidatePath('/profile')
  revalidatePath('/admin/orders')

  return {
    success: true,
    order_number: order.order_number,
    orderId: order.id,
    totalAmount: totals.total_amount,
  }
}

export async function processCheckout(profile, items, paymentMethod = 'COD', couponCode) {
  const supabase = await createClient()
  const adminSupabase = createAdminClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { success: false, error: 'You must be logged in to checkout.' }

  const cleaned = cleanAddress(profile)
  if (cleaned.error) return { success: false, error: cleaned.error }
  profile = cleaned.address

  let addressId = ''
  const { data: existingAddress } = await adminSupabase
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const addressFields = {
    full_name: profile.fullName,
    phone: profile.phone,
    alternate_phone: profile.alternatePhone || null,
    address_line_1: profile.street,
    city: profile.city,
    state: profile.state,
    postal_code: profile.zipCode,
    country: STORE.country,
  }

  // Earlier orders point at their address row, so this never changes one an
  // order uses (see lib/savedAddresses.js).
  if (existingAddress) {
    try {
      addressId = await saveAddressChange(adminSupabase, existingAddress, addressFields)
    } catch (e) {
      console.error('Checkout address save failed:', e)
      return { success: false, error: 'Failed to save address.' }
    }
  }

  if (!addressId) {
    await adminSupabase.from('addresses').update({ is_default: false }).eq('user_id', user.id)
    const { data: newAddress, error: addressError } = await adminSupabase
      .from('addresses')
      .insert({
        id: crypto.randomUUID(),
        user_id: user.id,
        ...addressFields,
        is_default: true,
      })
      .select('id')
      .single()

    if (addressError || !newAddress) {
      return { success: false, error: addressError?.message || 'Failed to save address.' }
    }
    addressId = newAddress.id
  }

  const resolved = await resolveOrderItems(adminSupabase, items || [])
  if (resolved.error) return { success: false, error: resolved.error }

  await adminSupabase.from('cart_items').delete().eq('user_id', user.id)
  const { error: cartError } = await adminSupabase.from('cart_items').insert(
    resolved.items.map((item) => ({
      user_id: user.id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    }))
  )

  if (cartError) {
    return { success: false, error: cartError.message || 'Failed to sync cart.' }
  }

  return await createOrder(addressId, paymentMethod, items, couponCode)
}

// Called from the browser after Razorpay Checkout succeeds. The signature is
// HMAC(order_id|payment_id) keyed with our secret, so only a genuine Razorpay
// payment can pass — no login check is needed, and the webhook independently
// confirms the same payment as a backup.
export async function verifyRazorpayPayment(razorpayPaymentId, razorpayOrderId, razorpaySignature) {
  if (!verifyRazorpayPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    return { success: false, error: 'Payment verification failed: invalid signature.' }
  }

  const result = await processRazorpayPayment({ razorpayOrderId, razorpayPaymentId })
  if (result.ok === false) {
    return { success: false, error: 'We could not match this payment to an order.' }
  }

  revalidatePath('/cart')
  revalidatePath('/checkout')
  revalidatePath('/profile')
  revalidatePath('/admin/orders')
  return { success: true, orderNumber: result.orderNumber }
}

// Called when the customer dismisses the Razorpay modal without paying.
// createOrder() inserts the order row before the modal opens (Razorpay needs
// a receipt/order_id up front), so a cancelled payment would otherwise leave
// a permanent "pending" order cluttering the admin dashboard.
export async function cancelPendingRazorpayOrder(orderId, razorpayOrderId) {
  if (!orderId) return
  try {
    const userSupabase = await createClient()
    const {
      data: { user },
    } = await userSupabase.auth.getUser()
    if (!user) return

    const adminSupabase = createAdminClient()
    const { data: order } = await adminSupabase
      .from('orders')
      .select('id, payment_status, razorpay_order_id')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .maybeSingle()

    // Already resolved (paid, or cancelled by an earlier call) — nothing to do.
    if (!order || order.payment_status !== 'pending') return

    // Razorpay's modal `ondismiss` only means "the modal closed" — for a UPI
    // intent payment it fires the moment the browser switches to the UPI
    // app, well before we know whether the payment actually went through.
    // Don't guess from our own DB timing; ask Razorpay directly, since its
    // order status is the source of truth on whether money actually moved.
    // `orders.razorpay_order_id` isn't written to the DB until payment is
    // verified, so at this point it's normally still null — take it from the
    // caller (the browser has it from the moment the Razorpay order was
    // created) and fall back to the DB value in case it's already been
    // backfilled.
    const rzpOrderId = order.razorpay_order_id || razorpayOrderId
    if (rzpOrderId) {
      const rzpOrder = await fetchRazorpayOrder(rzpOrderId)
      if (rzpOrder?.status === 'paid') {
        // Payment succeeded after all — leave it alone. The webhook (or
        // verifyRazorpayPayment) will mark it paid, if it hasn't already.
        return
      }
      if (!rzpOrder) {
        // Couldn't reach Razorpay to confirm — safer to leave the order as
        // pending than to risk cancelling a payment that actually succeeded.
        return
      }
    }

    // Never delete the order or its items — mark it cancelled instead, so a
    // mistaken or premature cancel can never destroy data. The admin order
    // list already hides non-paid, non-COD orders, so this stays invisible
    // clutter unless someone deliberately looks for it.
    await adminSupabase
      .from('orders')
      .update({ order_status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('payment_status', 'pending')

    revalidatePath('/admin/orders')
  } catch (e) {
    console.warn('Failed to cancel pending order:', e)
  }
}
