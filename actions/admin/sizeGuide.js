'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { cleanSizeGuide } from '@/lib/sizeGuide'

const FAILED = 'Could not save the size guide. Please try again.'

export async function updateSizeGuide(input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const { guide, error: invalid } = cleanSizeGuide(input)
  if (invalid) return { success: false, error: invalid }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateSizeGuide read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient
    .from('settings')
    .upsert(
      { id: 'site_settings', announcements: { ...base, size_guide: guide } },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('updateSizeGuide save error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/size-guide')
  revalidatePath('/admin/size-guide')
  return { success: true, guide }
}
