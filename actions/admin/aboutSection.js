'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { cleanAboutPage } from '@/lib/aboutSection'

const FAILED = 'Could not save the About page. Please try again.'

export async function updateAboutPage(input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const { page, error: invalid } = cleanAboutPage(input)
  if (invalid) return { success: false, error: invalid }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateAboutPage read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient
    .from('settings')
    .upsert(
      { id: 'site_settings', announcements: { ...base, about_page: page } },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('updateAboutPage save error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/about')
  revalidatePath('/admin/about-section')
  return { success: true, page }
}
