import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopHeroBanner from './_components/ShopHeroBanner'
import ShopGrid from './_components/ShopGrid'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { parseProductColors, selectDisplayVariant, sizeVariants } from '@/lib/productVariants'
import { slugify } from '@/lib/shopProducts'
import { DEFAULT_ALL_PRODUCTS_IMAGE } from '@/lib/assets'
import { DEFAULT_SHOP_BANNER, readShopBanner } from '@/lib/shopBanner'

export const metadata = {
  title: 'Shop Streetwear Collection | SINETERO',
  description:
    'Shop SINETERO hoodies, sweatshirts, jackets, t-shirts, caps and accessories.',
}

export default async function ShopPage({ searchParams }) {
  const resolvedSearchParams = await searchParams
  const searchQuery = resolvedSearchParams.search || ''
  const featuredOnly = resolvedSearchParams.featured === 'true'
  const categoryParam = resolvedSearchParams.category || ''

  let productsData = []
  let categoriesData = []
  let allProductsImage = DEFAULT_ALL_PRODUCTS_IMAGE
  let bannerPhotos = DEFAULT_SHOP_BANNER

  try {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    let productsQuery = supabase
      .from('products')
      .select(
        `
        id, name, slug, category_id, is_active, badge, rating, review_count, price, oldPrice, featured_image_url, color_group_id, color_name, created_at,
        product_images ( image_url ),
        product_variants ( id, variant_name, price, original_price, stock_quantity, is_active )
      `
      )
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (searchQuery) {
      productsQuery = productsQuery.ilike('name', `%${searchQuery}%`)
    }

    if (featuredOnly) {
      productsQuery = productsQuery.eq('is_featured', true)
    }

    const { data: pData } = await productsQuery
    if (pData) productsData = pData

    const { data: cData } = await adminSupabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('name')
    if (cData) categoriesData = cData

    const { data: settings } = await adminSupabase
      .from('settings')
      .select('announcements')
      .eq('id', 'site_settings')
      .maybeSingle()
    allProductsImage = settings?.announcements?.all_products_image || DEFAULT_ALL_PRODUCTS_IMAGE
    bannerPhotos = readShopBanner(settings)
  } catch (err) {
    console.error('ShopPage: Supabase query fallback to local catalogue', err)
  }

  // Parse DB products
  const dbProducts = (productsData || []).map((p) => {
    const variant = selectDisplayVariant(p.product_variants)

    return {
      id: p.id,
      variant_id: variant?.id || null,
      name: p.name,
      slug: p.slug || slugify(p.name) || p.id,
      category_id: p.category_id,
      is_active: p.is_active,
      image_url: p.featured_image_url || p.product_images?.[0]?.image_url || '/images/fallback.svg',
      price: variant?.price || p.price || 0,
      oldPrice: variant?.original_price || p.oldPrice || undefined,
      badge: p.badge,
      variants: sizeVariants(p.product_variants),
      rating: Number(p.rating) || 0,
      review_count: Number(p.review_count) || 0,
      colors: parseProductColors(p.color_name),
    }
  })

  return (
    <>
      <Header />
      <main className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
        {/* ── Streetwear Graffiti Hero Banner ── */}
        <ShopHeroBanner photos={bannerPhotos} />

        {/* ── Main Catalog & Filters Container ── */}
        <div className="mx-auto max-w-wrap px-4 pb-16 sm:pb-24 md:px-10 lg:px-16 xl:px-28">
          <ShopGrid
            initialProducts={dbProducts}
            categories={categoriesData}
            allProductsImage={allProductsImage}
            selectedCategory={categoryParam}
          />
        </div>
      </main>
      <Footer />
    </>
  )
}
