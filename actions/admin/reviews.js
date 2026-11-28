'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 100

// A product's stars and review count come only from its approved reviews.
async function recalculateProductReviewStats(adminClient, productId) {
  const { data, error } = await adminClient
    .from('reviews')
    .select('rating')
    .eq('product_id', productId)
    .eq('is_approved', true)

  if (error) {
    console.error('Error fetching approved reviews:', error)
    return
  }

  const count = data.length
  const average = count
    ? Number((data.reduce((sum, review) => sum + Number(review.rating), 0) / count).toFixed(1))
    : 0

  const { data: product, error: updateError } = await adminClient
    .from('products')
    .update({ rating: average, review_count: count })
    .eq('id', productId)
    .select('slug')
    .maybeSingle()
  if (updateError) console.error('Error saving review stats:', updateError)

  revalidatePath(`/shop/${product?.slug || productId}`)
}

async function findReview(adminClient, reviewId) {
  const { data, error } = await adminClient
    .from('reviews')
    .select('product_id')
    .eq('id', reviewId)
    .maybeSingle()
  if (error) console.error('findReview error:', error)
  return data
}

function refresh() {
  revalidatePath('/admin/reviews')
  // The dashboard counts reviews waiting, and the home page shows approved ones.
  revalidatePath('/admin')
  revalidatePath('/')
  revalidatePath('/shop')
}

// Shows a review on the website, or takes it off again without deleting it.
export async function setReviewApproval(reviewId, approved) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const failed = { success: false, error: 'Could not update the review. Please try again.' }
  if (!isId(reviewId) || typeof approved !== 'boolean') return failed

  const review = await findReview(admin.adminClient, reviewId)
  if (!review) return { success: false, error: 'Review not found. Please refresh the page.' }

  const { error } = await admin.adminClient
    .from('reviews')
    .update({ is_approved: approved })
    .eq('id', reviewId)
  if (error) {
    console.error('setReviewApproval error:', error)
    return failed
  }

  await recalculateProductReviewStats(admin.adminClient, review.product_id)
  refresh()
  return { success: true }
}

export async function deleteReview(reviewId) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const failed = { success: false, error: 'Could not delete the review. Please try again.' }
  if (!isId(reviewId)) return failed

  const review = await findReview(admin.adminClient, reviewId)

  const { error } = await admin.adminClient.from('reviews').delete().eq('id', reviewId)
  if (error) {
    console.error('deleteReview error:', error)
    return failed
  }

  if (review) await recalculateProductReviewStats(admin.adminClient, review.product_id)
  refresh()
  return { success: true }
}
