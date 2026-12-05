'use server'

import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { MAX_FAQ_ANSWER, MAX_FAQ_QUESTION, faqCategory } from '@/lib/faqCategories'

const FAILED = 'Could not save the FAQ. Please try again.'

// Checks the form values before they are saved.
function readFaq(formData) {
  const question = String(formData.get('question') || '').trim()
  const answer = String(formData.get('answer') || '').trim()
  if (!question || !answer) return { error: 'Question and answer are required' }
  if (question.length > MAX_FAQ_QUESTION || answer.length > MAX_FAQ_ANSWER) {
    return {
      error: `Keep the question under ${MAX_FAQ_QUESTION} and the answer under ${MAX_FAQ_ANSWER} characters.`,
    }
  }
  return { faq: { question, answer, category: faqCategory(formData.get('category')) } }
}

export async function getGlobalFaqs() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('global_faqs')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) {
    console.error('Error fetching global FAQs:', error)
    return { success: false, error: 'Could not load the questions.' }
  }

  return { success: true, data }
}

export async function addGlobalFaq(formData) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const { faq, error: invalid } = readFaq(formData)
  if (invalid) return { success: false, error: invalid }

  // One below the current first, so the new question is shown at the top.
  const { data: first, error: orderError } = await supabase
    .from('global_faqs')
    .select('display_order')
    .order('display_order', { ascending: true })
    .limit(1)
  if (orderError) {
    console.error('addGlobalFaq error:', orderError)
    return { success: false, error: FAILED }
  }

  const newOrder = (first?.[0]?.display_order ?? 1) - 1

  const { data, error } = await supabase
    .from('global_faqs')
    .insert([
      {
        ...faq,
        display_order: newOrder,
      },
    ])
    .select()

  if (error) {
    console.error('addGlobalFaq error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/faq')
  revalidatePath('/admin/settings/faqs')
  revalidatePath('/product/[slug]', 'page')
  revalidatePath('/contact')
  revalidatePath('/', 'layout')
  return { success: true, data: data[0] }
}

export async function updateGlobalFaq(id, formData) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const { faq, error: invalid } = readFaq(formData)
  if (invalid) return { success: false, error: invalid }

  const { data, error } = await supabase
    .from('global_faqs')
    .update(faq)
    .eq('id', id)
    .select()

  if (error) {
    console.error('updateGlobalFaq error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/faq')
  revalidatePath('/admin/settings/faqs')
  revalidatePath('/product/[slug]', 'page')
  revalidatePath('/contact')
  revalidatePath('/', 'layout')
  return { success: true, data: data[0] }
}

export async function deleteGlobalFaq(id) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const { error } = await supabase.from('global_faqs').delete().eq('id', id)

  if (error) {
    console.error('global FAQ error:', error)
    return { success: false, error: FAILED }
  }

  revalidatePath('/faq')
  revalidatePath('/admin/settings/faqs')
  revalidatePath('/product/[slug]', 'page')
  revalidatePath('/contact')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateGlobalFaqOrders(orders) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  // Update display order for each item
  for (const item of orders) {
    const { error } = await supabase
      .from('global_faqs')
      .update({ display_order: item.display_order })
      .eq('id', item.id)

    if (error) {
      console.error('global FAQ error:', error)
      return { success: false, error: FAILED }
    }
  }

  revalidatePath('/faq')
  revalidatePath('/admin/settings/faqs')
  revalidatePath('/product/[slug]', 'page')
  revalidatePath('/contact')
  revalidatePath('/', 'layout')
  return { success: true }
}
