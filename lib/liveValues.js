// Server only: the current figures behind the {words} in liveText.js. A figure
// that cannot be read is left out, never guessed.
import { fetchAll } from './fetchAll'
import { SIZE_ORDER, variantSize } from './productVariants'
import { isRazorpayEnabled } from './razorpay'
import { formatPrice } from './store'

export async function getLiveValues(db) {
  const values = { payment: isRazorpayEnabled() ? 'COD + Online' : 'COD' }

  const [settings, products, categories] = await Promise.all([
    db.from('settings').select('shipping').eq('id', 'site_settings').maybeSingle(),
    fetchAll(() =>
      db
        .from('products')
        .select('id, category_id, product_variants ( variant_name, is_active )')
        .eq('is_active', true)
        .order('id')
    ),
    db.from('categories').select('id, slug, is_active'),
  ])
  for (const result of [settings, products, categories]) {
    if (result.error) console.error('getLiveValues error:', result.error)
  }

  const shipping = settings.data?.shipping
  for (const [word, key] of [
    ['free_shipping', 'free_threshold'],
    ['shipping_charge', 'flat_rate'],
    ['cod_charge', 'cod_charge'],
  ]) {
    if (Number.isFinite(Number(shipping?.[key]))) values[word] = formatPrice(shipping[key])
  }
  if (Number(shipping?.online_discount) > 0) {
    values.online_discount = `${Number(shipping.online_discount)}%`
  }

  if (!products.error) {
    values.products = String(products.data.length)

    const used = new Set(
      products.data
        .flatMap((product) => product.product_variants || [])
        .filter((variant) => variant.is_active !== false)
        .map((variant) => variantSize(variant.variant_name))
    )
    const sizes = SIZE_ORDER.filter((size) => used.has(size))
    if (sizes.length === 1) values.sizes = sizes[0]
    if (sizes.length > 1) values.sizes = `${sizes[0]} - ${sizes.at(-1)}`

    if (!categories.error) {
      // Live categories that hold at least one product.
      values.categories = String(
        categories.data.filter(
          (category) =>
            category.is_active !== false &&
            products.data.some(
              (p) => p.category_id === category.id || p.category_id === category.slug
            )
        ).length
      )
    }
  }

  return values
}
