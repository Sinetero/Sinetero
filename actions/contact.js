'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { MOBILE_HINT, isMobile, normalizeMobile } from '@/lib/contactFields'

export async function submitInquiry(formData) {
  const supabase = createAdminClient()

  const field = (name, max) => String(formData.get(name) || '').trim().slice(0, max)
  const first_name = field('first-name', 60)
  const last_name = field('last-name', 60)
  const email = field('email', 254)
  const message = field('message', 3000)
  const phone = normalizeMobile(field('phone', 20))

  if (!first_name || !last_name || !email || !message) {
    return { success: false, error: 'All fields are required.' }
  }

  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { success: false, error: 'Please provide a valid email address.' }
  }

  if (phone && !isMobile(phone)) {
    return { success: false, error: `${MOBILE_HINT}.` }
  }

  const payload = {
    first_name,
    last_name,
    email,
    message,
    status: 'unread',
  }

  if (phone) {
    payload.phone = phone
  }

  let { error } = await supabase.from('contact_inquiries').insert([payload])

  // Graceful fallback if 'phone' column doesn't exist yet in Supabase schema
  if (error && error.code === 'PGRST204' && payload.phone) {
    delete payload.phone
    const retry = await supabase.from('contact_inquiries').insert([payload])
    error = retry.error
  }

  if (error) {
    console.error('Failed to submit inquiry:', error)
    return { success: false, error: 'Something went wrong. Please try again later.' }
  }

  revalidatePath('/admin/inquiries')
  return { success: true }
}
