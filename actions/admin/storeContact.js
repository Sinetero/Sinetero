'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { cleanContact } from '@/lib/storeContact'

const FAILED = 'Could not save the contact details. Please try again.'

export async function updateStoreContact(input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const { contact, error: invalid } = cleanContact(input)
  if (invalid) return { success: false, error: invalid }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateStoreContact read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient
    .from('settings')
    .upsert(
      { id: 'site_settings', announcements: { ...base, store_contact: contact } },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('updateStoreContact save error:', error)
    return { success: false, error: FAILED }
  }

  // The footer and floating buttons are on every page.
  revalidatePath('/', 'layout')
  return { success: true, contact }
}
