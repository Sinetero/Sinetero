'use server'

import crypto from 'crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Reviews need a signed-in customer and appear only after an admin approves them.
export async function submitReview(_prevState, formData) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Please log in to write a review.' }

    const productId = String(formData.get('product_id') || '').trim()
    const rating = Number.parseInt(formData.get('rating'), 10)
    const comment = String(formData.get('comment') || '')
      .trim()
      .slice(0, 1000)

    if (!productId) return { error: 'Product ID is required.' }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { error: 'Please select a valid rating between 1 and 5 stars.' }
    }
    if (!comment) return { error: 'Please enter a review message.' }

    const admin = createAdminClient()
    const { data: product } = await admin
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('is_active', true)
      .maybeSingle()
    if (!product) return { error: 'This product is no longer available.' }

    const { data: existing } = await admin
      .from('reviews')
      .select('id')
      .eq('product_id', product.id)
      .eq('user_id', user.id)
      .limit(1)
    if (existing?.length) return { error: 'You have already reviewed this product.' }

    const { error } = await admin.from('reviews').insert({
      id: crypto.randomUUID(),
      product_id: product.id,
      user_id: user.id,
      rating,
      review_text: comment,
      is_approved: false,
    })
    if (error) throw error

    revalidatePath('/admin/reviews')
    return { success: true, pending: true }
  } catch (err) {
    console.error('Error submitting review:', err)
    return { error: 'Failed to submit review. Please try again.' }
  }
}
