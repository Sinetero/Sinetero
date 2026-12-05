import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'

import ProductCatalogManager from './_components/ProductCatalogManager'

export const metadata = {
  title: 'Products | SINETERO Admin',
}

export const dynamic = 'force-dynamic'

export default async function ProductsPage({ searchParams }) {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')
  const params = await searchParams

  const [products, categories] = await Promise.all([
    admin.adminClient
      .from('products')
      .select(
        `
        *,
        categories(id, name),
        product_variants(id, variant_name, price, original_price, stock_quantity, is_active),
        product_images(id, image_url, sort_order)
      `
      )
      .order('created_at', { ascending: false }),
    admin.adminClient.from('categories').select('id, name').eq('is_active', true).order('created_at', { ascending: false }),
  ])

  if (products.error) console.error('ProductsPage products error:', products.error)
  if (categories.error) console.error('ProductsPage categories error:', categories.error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Products</h1>
      {/* A read error must not look like an empty shop. */}
      {products.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the products. Please refresh the page.
        </p>
      ) : (
        <ProductCatalogManager
          initialProducts={products.data || []}
          categories={categories.data || []}
          initialStatus={params?.show === 'restock' ? 'restock' : 'all'}
        />
      )}
    </div>
  )
}
