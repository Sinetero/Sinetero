'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { sendNewsletterCampaignEmail } from '@/lib/email'
import { cleanCampaign } from '@/lib/campaign'

const NOT_SET_UP = 'Email sending is not set up yet. Add BREVO_API_KEY to your .env file.'
// The database returns at most this many rows at a time.
const PAGE = 1000
// Emails sent at the same time, to stay within the email service limits.
const BATCH = 5

async function allSubscribers(supabase, columns) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('newsletter_subscriptions')
      .select(columns)
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

export async function getSubscribers() {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, subscribers: [], error: 'Unauthorized' }

  try {
    const subscribers = await allSubscribers(admin.adminClient, 'id, email, created_at')
    return { success: true, subscribers }
  } catch (error) {
    console.error('getSubscribers error:', error)
    return { success: false, subscribers: [], error: 'Could not load the subscribers.' }
  }
}

export async function deleteSubscriber(id) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: 'Unauthorized' }
  const failed = { success: false, error: 'Could not remove the subscriber. Please try again.' }
  if (!['string', 'number'].includes(typeof id) || !String(id) || String(id).length > 100) {
    return failed
  }

  const { error } = await admin.adminClient.from('newsletter_subscriptions').delete().eq('id', id)
  if (error) {
    console.error('deleteSubscriber error:', error)
    return failed
  }

  revalidatePath('/admin/subscribers')
  return { success: true }
}

// Sends one copy to the signed in admin's own address.
export async function sendTestCampaign(payload) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: 'Unauthorized' }
  const { campaign, error: invalid } = cleanCampaign(payload)
  if (invalid) return { success: false, error: invalid }
  if (!process.env.BREVO_API_KEY) return { success: false, error: NOT_SET_UP }

  const { data: profile, error } = await admin.adminClient
    .from('profiles')
    .select('email')
    .eq('id', admin.userId)
    .maybeSingle()
  if (error || !profile?.email) {
    console.error('sendTestCampaign profile error:', error)
    return { success: false, error: 'Your admin email address was not found.' }
  }

  try {
    await sendNewsletterCampaignEmail({
      ...campaign,
      subject: `[Test] ${campaign.subject}`,
      toEmail: profile.email,
    })
    return { success: true, email: profile.email }
  } catch (sendError) {
    console.error('sendTestCampaign send error:', sendError)
    return { success: false, error: 'The test email could not be sent. Check the email settings.' }
  }
}

export async function sendCampaignToSubscribers(payload) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: 'Unauthorized' }
  const { campaign, error: invalid } = cleanCampaign(payload)
  if (invalid) return { success: false, error: invalid }
  if (!process.env.BREVO_API_KEY) return { success: false, error: NOT_SET_UP }

  let emails
  try {
    const rows = await allSubscribers(admin.adminClient, 'id, email, created_at')
    emails = rows.map((row) => row.email).filter(Boolean)
  } catch (error) {
    console.error('sendCampaignToSubscribers read error:', error)
    return { success: false, error: 'Could not load the subscribers.' }
  }
  if (!emails.length) return { success: false, error: 'There are no subscribers yet.' }

  let sentCount = 0
  let failedCount = 0
  for (let i = 0; i < emails.length; i += BATCH) {
    await Promise.all(
      emails.slice(i, i + BATCH).map(async (toEmail) => {
        try {
          await sendNewsletterCampaignEmail({ ...campaign, toEmail })
          sentCount++
        } catch (error) {
          console.error('Campaign email failed:', error?.message)
          failedCount++
        }
      })
    )
  }

  if (!sentCount) {
    return { success: false, error: 'No email could be sent. Check the email settings.' }
  }
  return { success: true, sentCount, failedCount }
}
