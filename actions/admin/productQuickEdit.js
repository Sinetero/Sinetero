'use server'

// Small edits made straight from the product list: show or hide, and stock.
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/adminAuth'
import { syncCategoryProductCounts } from '@/lib/categoryCounts'

const FAILED = 'Could not save. Please try again.'
const MAX_STOCK = 100000
const MAX_SIZES = 200

const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 100

function refresh(slug) {
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath('/')
  if (slug) revalidatePath(`/shop/${slug}`)
}

export async function setProductVisibility(productId, visible) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(productId) || typeof visible !== 'boolean') return { success: false, error: FAILED }

  const { data, error } = await admin.adminClient
    .from('products')
    .update({ is_active: visible, updated_at: new Date().toISOString() })
    .eq('id', productId)
    .select('slug')
    .maybeSingle()

  if (error || !data) {
    console.error('setProductVisibility error:', error)
    return { success: false, error: FAILED }
  }

  await syncCategoryProductCounts(admin.adminClient)
  revalidatePath('/admin/categories')
  refresh(data.slug)
  return { success: true }
}

// `stock` lists only the sizes that changed: [{ id, quantity }].
export async function updateStock(productId, stock) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  if (!isId(productId) || !Array.isArray(stock) || !stock.length || stock.length > MAX_SIZES) {
    return { success: false, error: FAILED }
  }

  const valid = stock.every(
    (item) =>
      isId(item?.id) &&
      Number.isInteger(item.quantity) &&
      item.quantity >= 0 &&
      item.quantity <= MAX_STOCK
  )
  if (!valid) {
    return { success: false, error: `Stock must be a whole number from 0 to ${MAX_STOCK}.` }
  }

  const now = new Date().toISOString()
  const saved = await Promise.all(
    stock.map(({ id, quantity }) =>
      admin.adminClient
        .from('product_variants')
        .update({ stock_quantity: quantity, updated_at: now })
        .eq('id', id)
        // A size is only changed when it belongs to this product.
        .eq('product_id', productId)
        .select('id')
        .maybeSingle()
    )
  )

  const { data: product } = await admin.adminClient
    .from('products')
    .select('slug')
    .eq('id', productId)
    .maybeSingle()
  refresh(product?.slug)

  const failed = saved.find((result) => result.error || !result.data)
  if (failed) {
    console.error('updateStock error:', failed.error)
    return { success: false, error: 'Some sizes were not saved. Please refresh and try again.' }
  }
  return { success: true }
}
