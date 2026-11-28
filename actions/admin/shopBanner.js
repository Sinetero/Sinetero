'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { MAX_BANNER_PHOTOS, isBannerUrl } from '@/lib/shopBanner'

const FAILED = 'Could not save the banner. Please try again.'

// Saves the shop banner photos in the given order. An empty list restores the
// default photos.
export async function updateShopBanner(photos) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  if (!Array.isArray(photos) || photos.length > MAX_BANNER_PHOTOS || !photos.every(isBannerUrl)) {
    return {
      success: false,
      error: `Use up to ${MAX_BANNER_PHOTOS} uploaded photos or https:// image links.`,
    }
  }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateShopBanner read error:', readError)
    return { success: false, error: FAILED }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient
    .from('settings')
    .upsert(
      { id: 'site_settings', announcements: { ...base, shop_banner: photos } },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('updateShopBanner save error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/shop')
  revalidatePath('/admin/shop-banner')
  return { success: true }
}
