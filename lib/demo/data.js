// SAMPLE DATA - used only while no Supabase project is connected (demo mode).
// Nothing here is written to your real database.
const CREATED = '2026-01-01T00:00:00.000Z'

const categories = [
  ['hoodies', 'Hoodies'],
  ['sweatshirts', 'Sweatshirts'],
  ['jackets', 'Jackets'],
  ['t-shirts', 'T-Shirts'],
  ['caps', 'Caps'],
  ['accessories', 'Accessories'],
].map(([id, name], index) => ({
  id,
  slug: id,
  name,
  description: `SINETERO ${name.toLowerCase()}.`,
  image_url: `/images/categories/${id}.webp`,
  count: '',
  is_active: true,
  created_at: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
}))

const CLOTHING_SIZES = ['S', 'M', 'L', 'XL', 'XXL']

const catalogue = [
  ['classic-hoodie', 'SINETERO Classic Hoodie', 'hoodies', 1499, 'Sage Green', true],
  ['zip-sweatshirt', 'Zip Sweatshirt', 'sweatshirts', 1799, 'Royal Blue', true],
  ['urban-hoodie', 'Urban Hoodie', 'hoodies', 1499, 'Black', true],
  ['essential-hoodie', 'Essential Hoodie', 'hoodies', 1499, 'Maroon', true],
  ['street-jacket', 'Street Jacket', 'jackets', 2999, 'Charcoal', false],
  ['logo-tee', 'Logo Tee', 't-shirts', 799, 'White', false],
  ['logo-cap', 'Logo Cap', 'caps', 499, 'Black', false],
  ['city-backpack', 'City Backpack', 'accessories', 1999, 'Black', false],
]

const products = catalogue.map(([slug, name, categoryId, price, color, featured], index) => {
  const id = `demo-${slug}`
  const sizes = ['caps', 'accessories'].includes(categoryId) ? ['One Size'] : CLOTHING_SIZES
  const image = `/images/products/${slug}.webp`
  const created = new Date(Date.UTC(2026, 0, 20 - index)).toISOString()
  return {
    id,
    slug,
    name,
    category_id: categoryId,
    price,
    oldPrice: null,
    featured_image_url: image,
    badge: null,
    rating: 0,
    review_count: 0,
    is_active: true,
    is_featured: featured,
    color_name: color,
    color_hex: null,
    color_group_id: null,
    short_description: 'Premium cotton, a modern fit and all-day comfort.',
    description:
      'A versatile everyday piece made from soft premium cotton, finished with durable stitching.',
    use_global_faqs: true,
    use_global_size_chart: true,
    created_at: created,
    updated_at: created,
    categories: categories.find((c) => c.id === categoryId),
    product_images: [
      { id: `${id}-img`, product_id: id, image_url: image, sort_order: 0, color_name: color },
    ],
    product_variants: sizes.map((size, i) => ({
      id: `00000000-0000-4000-8${String(index).padStart(3, '0')}-${String(i).padStart(12, '0')}`,
      product_id: id,
      variant_name: size,
      price,
      original_price: null,
      stock_quantity: 25,
      is_active: true,
      created_at: CREATED,
    })),
    product_information: [
      { id: `${id}-info`, product_id: id, label: 'Fabric', value: 'Premium cotton', display_order: 0 },
    ],
    product_faqs: [],
  }
})

const reviews = [
  ['Amit Kumar', 'classic-hoodie', 'Super comfortable and great quality! The fit and fabric are just perfect.'],
  ['Rohit Sharma', 'urban-hoodie', 'Stylish, warm and durable. SINETERO hoodies are now my go-to choice.'],
  ['Sakib Ahmed', 'zip-sweatshirt', 'Loved the design and finishing. Feels premium and looks amazing.'],
].map(([name, slug, text], index) => {
  const product = products.find((p) => p.slug === slug)
  return {
    id: `demo-review-${index}`,
    product_id: product.id,
    user_id: `demo-user-${index}`,
    rating: 5,
    review_text: text,
    is_approved: true,
    created_at: CREATED,
    products: product,
    profiles: { full_name: name },
  }
})

export const DEMO_TABLES = {
  categories,
  products,
  product_images: products.flatMap((p) => p.product_images),
  product_variants: products.flatMap((p) => p.product_variants.map((v) => ({ ...v, products: p }))),
  product_information: products.flatMap((p) => p.product_information),
  reviews,
  settings: [
    {
      id: 'site_settings',
      announcements: {},
      shipping: { flat_rate: 99, free_threshold: 1999, cod_charge: 50, online_discount: 0 },
    },
  ],
}
