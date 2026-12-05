import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readHomeSections } from '@/lib/homeSections'

import CategoryManager from './_components/CategoryManager'

export const metadata = {
  title: 'Categories | SINETERO Admin',
}

export default async function CategoriesPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const [categories, products, settings] = await Promise.all([
    // Newest first, the same order the store shows them in.
    admin.adminClient.from('categories').select('*').order('created_at', { ascending: false }),
    admin.adminClient.from('products').select('category_id, is_active'),
    admin.adminClient
      .from('settings')
      .select('announcements')
      .eq('id', 'site_settings')
      .maybeSingle(),
  ])

  for (const result of [categories, products, settings]) {
    if (result.error) console.error('CategoriesPage error:', result.error)
  }

  const list = (categories.data || []).map((category) => {
    const own = (products.data || []).filter(
      (p) => p.category_id === category.id || p.category_id === category.slug
    )
    return {
      ...category,
      // null when the products could not be read, so no wrong number is shown
      productCount: products.error ? null : own.length,
      liveCount: own.filter((p) => p.is_active).length,
    }
  })

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Categories</h1>
      {/* A read error must not look like an empty list. */}
      {categories.error || settings.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the categories. Please refresh the page.
        </p>
      ) : (
        <CategoryManager
          initialCategories={list}
          allProductsImage={settings.data?.announcements?.all_products_image}
          shownOnHome={readHomeSections(settings.data).categories.visible}
        />
      )}
    </div>
  )
}
