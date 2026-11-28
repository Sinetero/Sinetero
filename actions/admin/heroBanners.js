'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { cleanHeroBanners } from '@/lib/heroBanners'
import { cleanHeroSections } from '@/lib/homeSections'

const FAILED = 'Could not save the banners. Please try again.'

export async function updateHeroBanners(input, points) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const { banners, error: invalid } = cleanHeroBanners(input)
  if (invalid) return { success: false, error: invalid }

  const extras = cleanHeroSections({ hero_extras: { points } })
  if (extras.error) return { success: false, error: extras.error }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateHeroBanners read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient.from('settings').upsert(
    {
      id: 'site_settings',
      announcements: {
        ...base,
        hero_banners: { banners },
        home_sections: { ...(base.home_sections || {}), ...extras.page },
      },
    },
    { onConflict: 'id' }
  )

  if (error) {
    console.error('updateHeroBanners save error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/')
  revalidatePath('/admin/hero-slides')
  return { success: true, banners, points: extras.page.hero_extras.points }
}
