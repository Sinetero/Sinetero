'use server'

import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

export async function getShippingSettings() {
  const supabase = await createClient()

  const { data, error } = await supabase.from('settings').select('shipping').single()

  if (error || !data?.shipping) {
    console.warn('Shipping settings not found in database, using safe defaults.')
    return {
      flat_rate: 99,
      free_threshold: 1999,
      cod_charge: 50,
      online_discount: 0,
    }
  }

  const shipping = data.shipping
  if (shipping.online_discount === undefined) {
    shipping.online_discount = 0
  }

  return shipping
}

// A charge must be a plain number inside its limits. Never trust the browser.
const isValid = (value, max) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max

export async function updateShippingSettings(flatRate, freeThreshold, codCharge, onlineDiscount) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }

  if (
    !isValid(flatRate, 100000) ||
    !isValid(freeThreshold, 1000000) ||
    !isValid(codCharge, 100000) ||
    !isValid(onlineDiscount, 100)
  ) {
    return { error: 'Please enter valid numbers. The discount can be 0 to 100.' }
  }

  // Update shipping config inside settings table
  const { error } = await admin.adminClient.from('settings').upsert(
    {
      id: 'site_settings',
      shipping: {
        flat_rate: flatRate,
        free_threshold: freeThreshold,
        cod_charge: codCharge,
        online_discount: onlineDiscount,
      },
    },
    { onConflict: 'id' }
  )

  if (error) {
    console.error('updateShippingSettings error:', error)
    return { error: 'Could not save the charges. Please try again.' }
  }

  revalidatePath('/admin/settings/shipping')
  revalidatePath('/policies/shipping')
  return { success: true }
}
