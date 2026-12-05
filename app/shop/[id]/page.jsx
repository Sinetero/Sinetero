import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ProductViewSection from './_components/ProductViewSection'
import YouMayAlsoLikeSection from './_components/YouMayAlsoLikeSection'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getProductSizeChartPublic } from '@/actions/size-charts'
import { parseProductColors, selectDisplayVariant } from '@/lib/productVariants'
import { slugify } from '@/lib/shopProducts'
import { publicName } from '@/lib/publicName'
import { readSizeGuide } from '@/lib/sizeGuide'
import JsonLd from '@/components/JsonLd'
import { absoluteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata({ params }) {
  const supabase = await createClient()
  const { id } = await params
  const decodedId = decodeURIComponent(id).trim()

  let { data: product } = await supabase
    .from('products')
    .select('id, slug, is_active, name, seo_title, seo_description, seo_keywords, featured_image_url')
    .eq('id', decodedId)
    .single()

  if (!product) {
    const { data: slugProduct } = await supabase
      .from('products')
      .select('id, slug, is_active, name, seo_title, seo_description, seo_keywords, featured_image_url')
      .eq('slug', decodedId)
      .single()
    product = slugProduct
  }

  if (!product) {
    const adminSupabase = createAdminClient()
    const { data: slugIlikeProduct } = await adminSupabase
      .from('products')
      .select('id, slug, is_active, name, seo_title, seo_description, seo_keywords, featured_image_url')
      .ilike('slug', decodedId)
      .single()
    product = slugIlikeProduct
  }

  if (!product) {
    return {}
  }

  const title = product.seo_title || `${product.name} | SINETERO`
  const description = product.seo_description || `Shop ${product.name} online at SINETERO.`
  const keywords = product.seo_keywords ? product.seo_keywords.split(',').map((k) => k.trim()) : []

  return {
    title,
    description,
    keywords,
    alternates: { canonical: `/shop/${encodeURIComponent(product.slug || product.id)}` },
    ...(product.is_active === false ? { robots: { index: false } } : {}),
    openGraph: {
      title,
      description,
      siteName: 'SINETERO',
      locale: 'en_IN',
      images: [{ url: product.featured_image_url || '/opengraph-image.png' }],
    },
  }
}

// Price, stock and rating for search results. Only real, approved reviews count.
function productSchema(product, images, variants, reviews) {
  const onSale = variants.filter((v) => v.is_active !== false && Number(v.price) > 0)
  if (onSale.length === 0) return null

  const url = absoluteUrl(`/shop/${encodeURIComponent(product.slug || slugify(product.name))}`)
  const prices = onSale.map((v) => Number(v.price))
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const description = String(product.description || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 5000)

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url,
    image: images.map((img) => img.image_url).filter(Boolean).map(absoluteUrl),
    ...(description ? { description } : {}),
    brand: { '@type': 'Brand', name: 'SINETERO' },
    offers: {
      ...(low === high
        ? { '@type': 'Offer', price: low }
        : { '@type': 'AggregateOffer', lowPrice: low, highPrice: high, offerCount: prices.length }),
      priceCurrency: 'INR',
      availability: onSale.some((v) => Number(v.stock_quantity) > 0)
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url,
    },
    ...(reviews.length > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(
              (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
            ),
            reviewCount: reviews.length,
          },
        }
      : {}),
  }
}

function renderProductPage(
  productData,
  categoryName,
  similarProducts,
  reviews,
  sizeChart,
  currentUser,
  shipping,
  sizeGuide
) {
  // Compile image array
  let images = []
  if (productData.product_images && productData.product_images.length > 0) {
    images = productData.product_images
  } else if (productData.gallery_images && productData.gallery_images.length > 0) {
    images = productData.gallery_images.map((img, i) => ({
      image_url: img,
      color_name: productData.colors?.[i]?.name || null,
    }))
  } else if (productData.featured_image_url) {
    images = [{ image_url: productData.featured_image_url }]
  }

  // Compile specifications (excluding Key Features)
  const information = (productData.product_information || [])
    .filter((item) => item.label !== 'Key Feature' && item.label !== 'Feature')
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))

  const variants = productData.product_variants || []

  const colors = Array.isArray(productData.colors)
    ? productData.colors
    : parseProductColors(productData.color_name)

  const realReviewCount =
    reviews.length > 0 ? reviews.length : Number(productData.review_count) || 0
  const realAverageRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
        )
      : realReviewCount > 0
        ? Number(productData.rating) || 0
        : 0

  // Parse dynamic features / checklist bullets from product_information table or raw data
  let bio = productData.short_description || null
  let parsedFeatures = []

  // Check product_information table first (clean dedicated relation)
  if (Array.isArray(productData.product_information)) {
    const fromInfo = productData.product_information
      .filter((item) => item.label === 'Key Feature' || item.label === 'Feature')
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((item) => item.value)
      .filter(Boolean)

    if (fromInfo.length > 0) {
      parsedFeatures = fromInfo
    }
  }

  // Fallback legacy parser for existing JSON strings
  if (parsedFeatures.length === 0) {
    if (
      productData.features &&
      Array.isArray(productData.features) &&
      productData.features.length > 0
    ) {
      parsedFeatures = productData.features
    } else if (productData.short_description) {
      try {
        if (productData.short_description.startsWith('{')) {
          const parsed = JSON.parse(productData.short_description)
          bio = parsed.bio || null
          if (Array.isArray(parsed.features)) {
            parsedFeatures = parsed.features
          }
        } else if (productData.short_description.startsWith('[')) {
          const jsonFeatures = JSON.parse(productData.short_description)
          bio = null
          if (Array.isArray(jsonFeatures)) {
            parsedFeatures = jsonFeatures
          }
        }
      } catch {}
    }
  }

  const schema =
    productData.is_active === false ? null : productSchema(productData, images, variants, reviews)

  return (
    <>
      {schema && <JsonLd data={schema} />}
      <Header />
      <main className="min-h-screen bg-cream pb-16 pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
        <div className="mx-auto w-full max-w-wrap px-4 pt-4 md:px-10 md:pt-7 lg:px-16 xl:px-28">
          {/* Main Product Showcase Section */}
          <ProductViewSection
            product={{
              id: productData.id,
              name: productData.name,
              badge: productData.badge || undefined,
              rating: realReviewCount > 0 ? realAverageRating : 0,
              review_count: realReviewCount,
              sold_count: productData.sold_count || undefined,
              short_description: bio,
              description: productData.description,
              features: parsedFeatures,
              specifications: productData.specifications,
              colors: colors,
            }}
            images={images}
            variants={variants}
            information={information}
            categoryName={categoryName}
            categoryId={productData.category_id}
            sizeChart={sizeChart}
            sizeGuide={sizeGuide}
            reviews={reviews}
            currentUser={currentUser}
            shipping={shipping}
          />

          {/* You May Also Like Section (matching home page card design & category) */}
          <YouMayAlsoLikeSection
            products={similarProducts}
            currentProductId={productData.id}
            categoryId={productData.category_id}
            categoryName={categoryName}
          />
        </div>
      </main>
      <Footer />
    </>
  )
}

export default async function ProductDetailPage({ params }) {
  const supabase = await createClient()
  const { id } = await params

  // Fetch active size chart from admin (product-specific or global)
  const initialSizeChartResult = await getProductSizeChartPublic(id)
  let sizeChart = null
  if (initialSizeChartResult.success && initialSizeChartResult.data) {
    sizeChart = {
      imageUrls: initialSizeChartResult.data.image_urls || [],
      title: initialSizeChartResult.data.name || 'Size Chart',
    }
  }

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser()
  const currentUser = authUser
    ? {
        id: authUser.id,
        name:
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0] ||
          'Customer',
      }
    : null

  // 2. Fetch from Supabase
  let productData = null
  const decodedId = decodeURIComponent(id).trim()
  const adminSupabase = createAdminClient()

  const PRODUCT_DETAIL_SELECT = `
    id, name, slug, category_id, is_active, badge, rating, review_count, short_description, description, featured_image_url, color_group_id, color_name, color_hex,
    use_global_size_chart, size_chart_image_url, size_chart_cloudinary_public_id, size_chart_id,
    product_images ( image_url, color_name ),
    product_variants ( id, variant_name, price, original_price, stock_quantity, is_active ),
    product_information ( label, value, display_order )
  `

  // Try 1: by id using public client
  const { data: byIdData } = await supabase
    .from('products')
    .select(PRODUCT_DETAIL_SELECT)
    .eq('id', decodedId)
    .single()

  if (byIdData) {
    productData = byIdData
  } else {
    // Try 2: by slug using public client
    const { data: bySlugData } = await supabase
      .from('products')
      .select(PRODUCT_DETAIL_SELECT)
      .eq('slug', decodedId)
      .single()

    if (bySlugData) {
      productData = bySlugData
    } else {
      // Try 3: case-insensitive slug using admin client (bypasses RLS or casing issues)
      const { data: bySlugIlike } = await adminSupabase
        .from('products')
        .select(PRODUCT_DETAIL_SELECT)
        .ilike('slug', decodedId)
        .single()

      if (bySlugIlike) {
        productData = bySlugIlike
      } else {
        // Try 4: by id using admin client
        const { data: byIdAdmin } = await adminSupabase
          .from('products')
          .select(PRODUCT_DETAIL_SELECT)
          .eq('id', decodedId)
          .single()

        if (byIdAdmin) {
          productData = byIdAdmin
        }
      }
    }
  }

  // Try 5: If slug search failed, search products where slugified name matches decodedId
  if (!productData) {
    const { data: allActive } = await adminSupabase
      .from('products')
      .select(PRODUCT_DETAIL_SELECT)
      .eq('is_active', true)
    if (allActive && allActive.length > 0) {
      const match = allActive.find((p) => {
        const computed = p.slug || slugify(p.name)
        return computed.toLowerCase() === decodedId.toLowerCase()
      })
      if (match) {
        productData = match
        if (!match.slug && match.name) {
          const generatedSlug = slugify(match.name)
          adminSupabase
            .from('products')
            .update({ slug: generatedSlug })
            .eq('id', match.id)
            .then(() => {})
        }
      }
    }
  }

  if (!productData) {
    console.error('Product not found in Supabase:', id)
    notFound()
  }

  // If accessed by raw UUID, redirect to clean SEO-friendly product name slug!
  const targetSlug = productData.slug || slugify(productData.name)
  if (targetSlug && decodedId === productData.id && decodedId !== targetSlug) {
    redirect(`/shop/${targetSlug}`)
  }

  // 4. Resolve Category Name for DB product
  const { data: category } = await supabase
    .from('categories')
    .select('name')
    .eq('id', productData.category_id)
    .single()

  const categoryName = category?.name || productData.category_id

  // 5. Fetch Size Chart if product has specific chart
  if (productData.id && productData.id !== id) {
    const dbSizeChartResult = await getProductSizeChartPublic(productData.id)
    if (dbSizeChartResult.success && dbSizeChartResult.data) {
      sizeChart = {
        imageUrls: dbSizeChartResult.data.image_urls || [],
        title: dbSizeChartResult.data.name || 'Size Chart',
      }
    } else {
      sizeChart = null
    }
  }

  // Ensure size chart is null if explicitly disabled on this product
  // (but not when the product picked a named chart from the library via size_chart_id)
  if (
    productData &&
    !productData.size_chart_id &&
    productData.use_global_size_chart === false &&
    (!productData.size_chart_image_url || productData.size_chart_image_url === 'disabled')
  ) {
    sizeChart = null
  }

  // 6. Fetch Similar Products (Category-based)
  const { data: similarProductsData } = await supabase
    .from('products')
    .select(
      `
      id, name, slug, category_id, is_active, badge, rating, review_count, featured_image_url, color_name,
      product_images ( image_url ),
      product_variants ( id, variant_name, price, original_price, stock_quantity, is_active )
    `
    )
    .eq('is_active', true)
    .eq('category_id', productData.category_id)
    .neq('id', productData.id)
    .limit(12)

  const similarProducts =
    similarProductsData && similarProductsData.length > 0
      ? similarProductsData.map((p) => {
          const variant = selectDisplayVariant(p.product_variants)
          return {
            id: p.id,
            slug: p.slug,
            name: p.name,
            category_id: p.category_id,
            category_name: categoryName,
            image_url: p.featured_image_url || p.product_images?.[0]?.image_url || '/images/fallback.svg',
            badge: p.badge,
            price: variant?.price || 0,
            oldPrice: variant?.original_price || undefined,
            rating: Number(p.rating) || 0,
            review_count: Number(p.review_count) || 0,
            color_name: p.color_name,
            product_images: p.product_images,
            product_variants: p.product_variants,
            gallery_images: (p.product_images || []).map((img) => img.image_url),
          }
        })
      : []

  // 7. Fetch Reviews
  // Visitors can't read profiles, so the server looks up just the reviewer's name
  // and shortens it before it reaches the browser. Emails are never selected.
  const { data: reviewsData } = await adminSupabase
    .from('reviews')
    .select(
      `
      id, rating, review_text, created_at,
      profiles:user_id ( full_name )
    `
    )
    .eq('product_id', productData.id)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })

  const reviews = (reviewsData || []).map((review) => ({
    ...review,
    profiles: { full_name: publicName(review.profiles?.full_name) },
    comment: review.review_text,
  }))

  // 8. Fetch Real-time Sales / Sold Count from order_items
  const { data: orderItemRows } = await supabase
    .from('order_items')
    .select('quantity')
    .eq('product_id', productData.id)

  const totalQuantitySold = (orderItemRows || []).reduce(
    (acc, item) => acc + (Number(item.quantity) || 1),
    0
  )

  // Delivery charges and the size guide come from the dashboard settings.
  const { data: settings, error: settingsError } = await supabase
    .from('settings')
    .select('shipping, announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (settingsError) console.error('Could not read store settings:', settingsError)

  const dynamicReviewCount =
    reviews.length > 0 ? reviews.length : Number(productData.review_count) || 0
  const dynamicRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
        )
      : dynamicReviewCount > 0
        ? Number(productData.rating) || 0
        : 0

  const dynamicProductData = {
    ...productData,
    rating: dynamicRating,
    review_count: dynamicReviewCount,
    sold_count:
      totalQuantitySold > 0 ? `${totalQuantitySold} sold` : productData.sold_count || undefined,
  }

  return renderProductPage(
    dynamicProductData,
    categoryName,
    similarProducts,
    reviews,
    sizeChart,
    currentUser,
    settings?.shipping || {},
    readSizeGuide(settings)
  )
}
