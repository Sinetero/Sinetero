'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { cleanTestimonials } from '@/lib/testimonials'

const FAILED = 'Could not save the testimonials. Please try again.'

export async function updateTestimonials(input) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const { testimonials, error: invalid } = cleanTestimonials(input)
  if (invalid) return { success: false, error: invalid }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateTestimonials read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient
    .from('settings')
    .upsert(
      { id: 'site_settings', announcements: { ...base, testimonials } },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('updateTestimonials save error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/')
  revalidatePath('/admin/testimonials')
  return { success: true, testimonials }
}
