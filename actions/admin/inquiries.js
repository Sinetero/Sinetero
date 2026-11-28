'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

const STATUSES = ['unread', 'read', 'replied']
const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 100

function refresh() {
  revalidatePath('/admin/inquiries')
  // The dashboard counts new messages.
  revalidatePath('/admin')
}

export async function getInquiries() {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, inquiries: [] }

  const { data, error } = await admin.adminClient
    .from('contact_inquiries')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('getInquiries error:', error)
    return { success: false, inquiries: [] }
  }
  return { success: true, inquiries: data || [] }
}

export async function setInquiryStatus(id, status) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const failed = { success: false, error: 'Could not update the message. Please try again.' }
  if (!isId(id) || !STATUSES.includes(status)) return failed

  const { error } = await admin.adminClient
    .from('contact_inquiries')
    .update({ status })
    .eq('id', id)

  if (error) {
    console.error('setInquiryStatus error:', error)
    return failed
  }
  refresh()
  return { success: true }
}

export async function deleteInquiry(id) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const failed = { success: false, error: 'Could not delete the message. Please try again.' }
  if (!isId(id)) return failed

  const { error } = await admin.adminClient.from('contact_inquiries').delete().eq('id', id)

  if (error) {
    console.error('deleteInquiry error:', error)
    return failed
  }
  refresh()
  return { success: true }
}
