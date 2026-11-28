'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'

// Saves the picture of the shop's "All Products" filter. An empty value restores
// the default picture.
export async function updateAllProductsImage(imageUrl) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }

  const url = String(imageUrl || '').trim()
  if (url.length > 500 || (url && !url.startsWith('https://') && !url.startsWith('/images/'))) {
    return { success: false, error: 'Image must be an uploaded file or an https:// URL.' }
  }

  const { data: settings, error: readError } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()

  // Never write over the other saved settings if they could not be read.
  if (readError) {
    console.error('updateAllProductsImage read error:', readError)
    return { success: false, error: 'Could not save the image. Please try again.' }
  }

  const current = settings?.announcements
  const base = current && !Array.isArray(current) ? current : { items: current || [] }

  const { error } = await admin.adminClient
    .from('settings')
    .upsert(
      { id: 'site_settings', announcements: { ...base, all_products_image: url } },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('updateAllProductsImage save error:', error)
    return { success: false, error: 'Could not save the image. Please try again.' }
  }

  revalidatePath('/shop')
  revalidatePath('/admin/categories')
  return { success: true }
}
