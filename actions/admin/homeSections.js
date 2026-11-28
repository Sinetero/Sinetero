'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { cleanHomeSections } from '@/lib/homeSections'

const FAILED = 'Could not save the home page. Please try again.'

// Saves only the sections that were sent; the others stay as they are.
async function save(input, clean, adminPath) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const { page, error: invalid } = clean(input)
  if (invalid) return { success: false, error: invalid }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('Home page read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient.from('settings').upsert(
    {
      id: 'site_settings',
      announcements: { ...base, home_sections: { ...(base.home_sections || {}), ...page } },
    },
    { onConflict: 'id' }
  )

  if (error) {
    console.error('Home page save error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/')
  revalidatePath(adminPath)
  return { success: true, page }
}

export async function updateHomePage(input) {
  return save(input, cleanHomeSections, '/admin/home-sections')
}

