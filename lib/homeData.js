import { DEFAULT_HERO_TEXT, DEFAULT_INSTAGRAM_IMAGES } from './homeContent'
import { readHomeSections } from './homeSections'
import { newBanner, readHeroBanners } from './heroBanners'
import { readTestimonials } from './testimonials'
import { publicName } from './publicName'
import { parseProductColors, selectDisplayVariant, sizeVariants } from './productVariants'
import { getHomeShoppableVideos, videoSectionSettingsFromRow } from './shoppableVideos'

const PRODUCT_SELECT = `
  id, name, slug, category_id, is_featured, is_active, badge, rating, review_count, price, "oldPrice", featured_image_url, color_name,
  product_images ( image_url ),
  product_variants ( id, variant_name, price, original_price, stock_quantity, is_active )
`

const productImage = (product) =>
  product?.featured_image_url || product?.product_images?.[0]?.image_url || '/images/fallback.svg'

// The same fields the shop page gives its product cards.
function formatProduct(product, categories) {
  const variant = selectDisplayVariant(product.product_variants)
  const price = Number(variant?.price || product.price || 0)
  const mrp = Number(variant?.original_price || product.oldPrice || 0)
  const oldPrice = mrp > price ? mrp : null
  const variants = sizeVariants(product.product_variants)
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category_id: product.category_id,
    category_name: categories.find((c) => c.id === product.category_id)?.name || 'Collection',
    price,
    oldPrice,
    discount: oldPrice ? `${Math.round(((oldPrice - price) / oldPrice) * 100)}% OFF` : null,
    rating: Number(product.rating) || 0,
    review_count: Number(product.review_count) || 0,
    badge: product.badge || null,
    image_url: productImage(product),
    colors: parseProductColors(product.color_name),
    variants,
    sizes: variants.filter((v) => v.stock > 0).map((v) => v.name),
    in_stock: variants.some((v) => v.stock > 0),
  }
}

function heroText(row) {
  return Object.fromEntries(
    Object.entries(DEFAULT_HERO_TEXT).map(([key, fallback]) => [key, row?.[key] || fallback])
  )
}

// Hidden banners are left out; the home page is never without one.
function shownBanners(banners) {
  const shown = banners.filter((banner) => banner.active)
  return shown.length ? shown : [newBanner()]
}

export async function getHomeData(supabase) {
  const [categories, products, slides, hero, settings, lookbook, reviews, videos] =
    await Promise.all([
      supabase.from('categories').select('*').order('created_at', { ascending: false }),
      supabase
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(24),
      supabase
        .from('hero_slides')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase.from('hero_section').select('*').eq('id', 'main').maybeSingle(),
      supabase
        .from('settings')
        .select('announcements, shipping')
        .eq('id', 'site_settings')
        .maybeSingle(),
      supabase
        .from('lookbook_images')
        .select('id, image_url, link_url')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .limit(12),
      supabase
        .from('reviews')
        .select(
          `id, rating, review_text,
           products ( id, name, slug, featured_image_url, product_images ( image_url ) ),
           profiles:user_id ( full_name )`
        )
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(12),
      getHomeShoppableVideos(supabase),
    ])

  const all = products.data || []
  const featured = all.filter((p) => p.is_featured)

  return {
    categories: (categories.data || []).filter((c) => c.is_active !== false).slice(0, 6),
    bestSellers: (featured.length ? featured : all)
      .slice(0, 4)
      .map((p) => formatProduct(p, categories.data || [])),
    heroBanners: shownBanners(
      readHeroBanners(settings.data, {
        text: heroText(hero.data),
        slides: (slides.data || []).filter((s) => !s.position || s.position === 'right'),
      })
    ),
    sections: readHomeSections(settings.data),
    testimonials: readTestimonials(settings.data),
    freeShippingFrom: settings.data?.shipping?.free_threshold ?? 1999,
    instagram: lookbook.data?.length ? lookbook.data : DEFAULT_INSTAGRAM_IMAGES,
    // Guests' email addresses are never sent to the browser.
    reviews: (reviews.data || [])
      .filter((r) => r.review_text && r.products)
      .slice(0, 3)
      .map((r) => ({
        id: r.id,
        rating: Number(r.rating) || 5,
        text: r.review_text.replace(/^\[Customer: [^\]]*\]\s*/, ''),
        name: publicName(r.profiles?.full_name),
        slug: r.products.slug || r.products.id,
        product_name: r.products.name,
        image_url: productImage(r.products),
      })),
    videos,
    videoSection: videoSectionSettingsFromRow(settings.data),
  }
}
