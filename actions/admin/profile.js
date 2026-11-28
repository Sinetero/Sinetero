'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { MOBILE_HINT, isMobile, normalizeMobile } from '@/lib/contactFields'

const MAX_NAME = 80

export async function getAdminProfile() {
  const admin = await requireAdmin()
  if (admin.ok === false) {
    return null
  }

  // Only the signed-in admin's own details.
  const { data, error } = await admin.adminClient
    .from('profiles')
    .select('full_name, email, phone')
    .eq('id', admin.userId)
    .maybeSingle()
  if (error) console.error('getAdminProfile error:', error)

  return data || { email: '', full_name: 'Admin', phone: '' }
}

// The email is the login address, so it is not changed here.
export async function updateAdminProfile(formData) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }

  const fullName = String(formData.get('fullName') || '')
    .trim()
    .slice(0, MAX_NAME)
  const phone = normalizeMobile(formData.get('phone'))

  if (!fullName) return { error: 'Full Name is required.' }
  if (phone && !isMobile(phone)) return { error: `${MOBILE_HINT}.` }

  const { error } = await admin.adminClient
    .from('profiles')
    .update({ full_name: fullName, phone: phone || null, updated_at: new Date().toISOString() })
    .eq('id', admin.userId)

  if (error) {
    console.error('updateAdminProfile error:', error)
    return { error: 'Could not save the profile. Please try again.' }
  }

  revalidatePath('/admin/settings/profile')
  return { success: true, profile: { full_name: fullName, phone } }
}
