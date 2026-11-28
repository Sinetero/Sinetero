'use server'

import { requireAdmin } from '@/lib/adminAuth'
import { syncCategoryProductCounts } from '@/lib/categoryCounts'
import { isImage } from '@/lib/contentSchema'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

const FAILED = 'Could not save the category. Please try again.'

const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 100

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Checks everything the form sends. Returns { category } or { error }.
function readCategory(formData) {
  const name = String(formData.get('name') || '').trim()
  const description = String(formData.get('description') || '').trim()
  const imageUrl = String(formData.get('image_url') || '').trim()
  const slug = slugify(name)

  if (!name || name.length > 100) return { error: 'Enter a name of up to 100 characters.' }
  if (!slug) return { error: 'The name needs at least one English letter or number.' }
  if (description.length > 1000) {
    return { error: 'Keep the description under 1000 characters.' }
  }
  if (imageUrl && !isImage(imageUrl)) {
    return { error: 'The picture must be an uploaded file or an https:// link.' }
  }

  return {
    category: {
      name,
      slug,
      description: description || null,
      image_url: imageUrl || null,
      is_active: formData.get('is_active') === 'on',
    },
  }
}

function saveError(error) {
  if (error.code === '23505') return { error: 'A category with this name already exists' }
  console.error('Category save error:', error)
  return { error: FAILED }
}

function refresh() {
  revalidatePath('/admin/categories')
  revalidatePath('/')
  revalidatePath('/shop')
}

export async function createCategory(_prevState, formData) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  const supabase = admin.adminClient

  const { category, error: invalid } = readCategory(formData)
  if (invalid) return { error: invalid }

  const { error } = await supabase
    .from('categories')
    .insert({ id: category.slug, ...category, count: '0 styles' })
  if (error) return saveError(error)

  await syncCategoryProductCounts(supabase)
  refresh()
  redirect('/admin/categories')
}

export async function updateCategory(_prevState, formData) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  const supabase = admin.adminClient

  const id = formData.get('id')
  if (!isId(id)) return { error: FAILED }
  const { category, error: invalid } = readCategory(formData)
  if (invalid) return { error: invalid }

  const { error } = await supabase.from('categories').update(category).eq('id', id)
  if (error) return saveError(error)

  await syncCategoryProductCounts(supabase)
  refresh()
  redirect('/admin/categories')
}

export async function deleteCategory(id) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  if (!isId(id)) return { error: 'Could not delete the category.' }

  const { error } = await admin.adminClient.from('categories').delete().eq('id', id)
  if (error) {
    console.error('deleteCategory error:', error)
    return { error: 'Could not delete the category. Please try again.' }
  }

  refresh()
  revalidatePath('/admin/products')
  return { success: true }
}

export async function toggleCategoryStatus(id, isActive) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  if (!isId(id) || typeof isActive !== 'boolean') return { error: FAILED }

  const { error } = await admin.adminClient
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    console.error('toggleCategoryStatus error:', error)
    return { error: FAILED }
  }

  refresh()
  return { success: true }
}
