'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// About a hundred years: until the admin activates the account again.
const BLOCKED = '876000h'
const FAILED = 'Could not update the account. Please try again.'

// Blocks or unblocks the account at the sign-in service.
async function setSignInBlock(adminClient, id, blocked) {
  try {
    const { error } = await adminClient.auth.admin.updateUserById(id, {
      ban_duration: blocked ? BLOCKED : 'none',
    })
    if (error) console.error('setSignInBlock error:', error.message)
    return !error
  } catch (error) {
    console.error('setSignInBlock error:', error?.message)
    return false
  }
}

export async function toggleCustomerStatus(id, isActive) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const failed = { success: false, error: FAILED }
  if (typeof id !== 'string' || !UUID.test(id) || typeof isActive !== 'boolean') return failed

  // Only customer accounts can be changed here, never an admin.
  const { data: customer, error: readError } = await admin.adminClient
    .from('profiles')
    .select('id')
    .eq('id', id)
    .eq('role', 'customer')
    .maybeSingle()
  if (readError || !customer) {
    if (readError) console.error('toggleCustomerStatus read error:', readError)
    return failed
  }

  if (isActive && !(await setSignInBlock(admin.adminClient, id, false))) return failed

  const { error } = await admin.adminClient
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', id)
    .eq('role', 'customer')
  if (error) {
    console.error('toggleCustomerStatus error:', error)
    return failed
  }

  revalidatePath('/admin/customers')

  if (!isActive && !(await setSignInBlock(admin.adminClient, id, true))) {
    return {
      success: true,
      warning: 'Suspended. New orders are stopped, but an open login could not be ended.',
    }
  }
  return { success: true }
}
