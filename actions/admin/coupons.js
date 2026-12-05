'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { cleanCoupon, couponProblem, couponStatus } from '@/lib/coupons'

const FAILED = 'Could not save the coupon. Please try again.'
const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 100

function refresh() {
  revalidatePath('/admin/settings/coupons')
  revalidatePath('/admin/announcements')
  revalidatePath('/', 'layout')
}

function saveError(error) {
  if (error.code === '23505') return { success: false, error: 'This code already exists.' }
  console.error('Coupon save error:', error)
  if (error.code === 'PGRST204') {
    return { success: false, error: 'Run sql/add-coupon-checkout.sql in Supabase, then save again.' }
  }
  return { success: false, error: FAILED }
}

export async function getCoupons() {
  const admin = await requireAdmin()
  if (admin.ok === false) return []

  const { data, error } = await admin.adminClient
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) console.error('getCoupons error:', error)
  return data || []
}

export async function createCoupon(input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const { coupon, error: invalid } = cleanCoupon(input)
  if (invalid) return { success: false, error: invalid }

  const { data, error } = await admin.adminClient
    .from('coupons')
    .insert({ ...coupon, id: crypto.randomUUID() })
    .select('*')
    .single()
  if (error) return saveError(error)

  refresh()
  return { success: true, coupon: data }
}

export async function updateCoupon(id, input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(id)) return { success: false, error: FAILED }
  const { coupon, error: invalid } = cleanCoupon(input)
  if (invalid) return { success: false, error: invalid }

  // The number of times it was used is never changed from here.
  const { data, error } = await admin.adminClient
    .from('coupons')
    .update(coupon)
    .eq('id', id)
    .select('*')
    .single()
  if (error) return saveError(error)

  refresh()
  return { success: true, coupon: data }
}

export async function toggleCouponStatus(id, isActive) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(id) || typeof isActive !== 'boolean') return { success: false, error: FAILED }

  const { error } = await admin.adminClient
    .from('coupons')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) return saveError(error)

  refresh()
  return { success: true }
}

export async function deleteCoupon(id) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const failed = { success: false, error: 'Could not delete the coupon. Please try again.' }
  if (!isId(id)) return failed

  const { error } = await admin.adminClient.from('coupons').delete().eq('id', id)
  if (error) {
    console.error('deleteCoupon error:', error)
    return failed
  }

  refresh()
  return { success: true }
}

// Public: the coupons the dashboard marked to be suggested at checkout, newest first.
// No other code is ever listed.
export async function getCheckoutCoupons() {
  const { data, error } = await createAdminClient()
    .from('coupons')
    .select(
      'code, type, value, min_purchase, max_discount, expires_at, starts_at, usage_limit, used_count, is_active'
    )
    .eq('is_active', true)
    .eq('show_at_checkout', true)
    .order('created_at', { ascending: false })
  if (error) {
    console.error('getCheckoutCoupons error:', error)
    return []
  }

  return data
    .filter((coupon) => couponStatus(coupon) === 'active')
    .map(({ code, type, value, min_purchase, max_discount }) => ({
      code,
      type,
      value: Number(value),
      min_purchase: Number(min_purchase || 0),
      max_discount: Number(max_discount || 0),
    }))
}

// Public: lets a shopper check one code they typed. Only the fields the checkout
// needs are returned.
export async function validateCoupon(code, subtotal) {
  const normalized = String(code || '')
    .toUpperCase()
    .trim()
    .slice(0, 40)
  if (!normalized) return { success: false, error: 'Invalid or inactive coupon code.' }

  const { data, error } = await createAdminClient()
    .from('coupons')
    .select(
      'code, type, value, min_purchase, max_discount, expires_at, starts_at, usage_limit, used_count, is_active'
    )
    .eq('code', normalized)
    .maybeSingle()
  if (error) console.error('validateCoupon error:', error)

  const problem = couponProblem(data, Number(subtotal) || 0)
  if (problem) return { success: false, error: problem }

  const { type, value, min_purchase, max_discount, expires_at } = data
  return {
    success: true,
    coupon: { code: data.code, type, value, min_purchase, max_discount, expires_at },
  }
}
