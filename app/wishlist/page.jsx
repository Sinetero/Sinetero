'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Heart, Laptop, Loader2, ShoppingBag, Zap } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SmartImage from '@/components/SmartImage'
import ShopProductCard from '@/app/shop/_components/ShopProductCard'
import { useToast } from '@/context/ToastContext'
import { createClient } from '@/lib/supabase/client'
import { parseProductColors, selectDisplayVariant, sizeVariants } from '@/lib/productVariants'
import { slugify } from '@/lib/shopProducts'
import { siteImage } from '@/lib/assets'

const PERKS = [
  [Heart, 'Save Your Favorites', 'Add products you love to your wishlist'],
  [Laptop, 'Saved On This Device', 'Your list stays in this browser'],
  [Zap, 'Shop Faster', 'Quick access to your saved items'],
]

// A live database row, in the shape the product card expects.
function toCard(row, categoryName) {
  const variant = selectDisplayVariant(row.product_variants)
  const price = variant?.price || Number(row.price) || 0
  const oldPrice = Number(variant?.original_price || row.oldPrice) || 0
  const variants = sizeVariants(row.product_variants)

  return {
    id: row.id,
    slug: row.slug || slugify(row.name) || row.id,
    name: row.name,
    category_name: categoryName || 'Collection',
    price,
    oldPrice: oldPrice > price ? oldPrice : null,
    discount: oldPrice > price ? `${Math.round(((oldPrice - price) / oldPrice) * 100)}% OFF` : null,
    image_url: row.featured_image_url || row.product_images?.[0]?.image_url || '/images/fallback.svg',
    badge: row.badge || undefined,
    rating: Number(row.rating) || 0,
    review_count: Number(row.review_count) || 0,
    colors: parseProductColors(row.color_name),
    variants,
    in_stock: variants.some((v) => v.stock > 0),
  }
}

const readStored = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}') || {}
  } catch {
    return {}
  }
}

export default function WishlistPage() {
  const [saved, setSaved] = useState(null) // { ids, cache } once read from this browser
  const [live, setLive] = useState(null) // Map of id -> product, once fetched
  const { showToast } = useToast()

  useEffect(() => {
    const load = () => {
      const map = readStored('sinetero_wishlist')
      setSaved({
        ids: Object.keys(map).filter((id) => map[id]),
        cache: readStored('sinetero_wishlist_products'),
      })
    }
    load()
    window.addEventListener('sinetero-wishlist-change', load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener('sinetero-wishlist-change', load)
      window.removeEventListener('storage', load)
    }
  }, [])

  // Prices, sizes and stock always come from the database.
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const supabase = createClient()
        const [products, categories] = await Promise.all([
          supabase
            .from('products')
            .select(
              `id, name, slug, category_id, badge, rating, review_count, color_name, price, "oldPrice", featured_image_url,
               product_images ( image_url ),
               product_variants ( id, variant_name, price, original_price, stock_quantity, is_active )`
            )
            .eq('is_active', true),
          supabase.from('categories').select('id, name'),
        ])
        if (products.error) throw products.error
        const names = new Map((categories.data || []).map((c) => [c.id, c.name]))
        setLive(
          new Map(products.data.map((row) => [row.id, toCard(row, names.get(row.category_id))]))
        )
      } catch (err) {
        console.warn('Could not load wishlist products:', err)
        setLive(new Map())
      }
    }
    fetchProducts()
  }, [])

  // A saved copy is only a fallback, so it offers no sizes: its price may be old.
  const items = useMemo(() => {
    if (!saved || !live) return []
    return saved.ids
      .map((id) => live.get(id) || (saved.cache[id] && { ...saved.cache[id], variants: [] }))
      .filter(Boolean)
  }, [saved, live])

  const loading = !saved || (!live && saved.ids.length > 0)

  const store = (map, cache) => {
    try {
      localStorage.setItem('sinetero_wishlist', JSON.stringify(map))
      localStorage.setItem('sinetero_wishlist_products', JSON.stringify(cache))
      window.dispatchEvent(new Event('sinetero-wishlist-change'))
    } catch (err) {
      console.error('Could not update the wishlist:', err)
    }
  }

  const remove = (id) => {
    const map = readStored('sinetero_wishlist')
    const cache = readStored('sinetero_wishlist_products')
    delete map[id]
    delete cache[id]
    store(map, cache)
    showToast('Removed from wishlist', 'info')
  }

  const clearAll = () => {
    store({}, {})
    showToast('Wishlist cleared', 'info')
  }

  return (
    <>
      <Header />

      <main className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
        {/* Banner */}
        <section className="relative overflow-hidden bg-ink text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[repeating-linear-gradient(150deg,transparent_0_9px,rgba(255,255,255,0.03)_9px_10px)]"
          />
          {/* Every slanted edge moves 48 units across, so they all run parallel */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-y-0 right-0 hidden h-full w-3/5 md:block"
          >
            <polygon points="48,0 100,0 100,100 0,100" fill="#10335C" />
            <polygon points="88,0 100,0 52,100 40,100" fill="#FDB714" />
          </svg>

          <div className="relative mx-auto flex max-w-wrap flex-col md:min-h-[270px] md:flex-row md:justify-between md:px-10 lg:px-16 xl:px-28">
            <div className="px-5 py-8 text-center md:self-center md:px-0 md:text-left">
              <p className="animate-fade-in-up text-xs font-extrabold uppercase tracking-[0.3em] text-gold-bright md:text-sm">
                Your Saved Drops
              </p>
              <h1 className="mt-2 animate-fade-in-up font-display text-4xl font-extrabold tracking-tight [animation-delay:90ms] md:text-6xl">
                My Wishlist
              </h1>
              <p className="mt-2 animate-fade-in-up text-white/75 [animation-delay:180ms] md:text-lg">
                Keep track of your favorite streetwear styles
              </p>
              <span className="mx-auto mt-4 block h-1 w-24 rounded-full bg-gold md:mx-0" />
            </div>

            {/* The rail is cut off at the bottom, so it sits on the edge of the banner */}
            <div className="relative mx-auto h-48 w-full max-w-[340px] shrink-0 self-end md:mx-0 md:h-[260px] md:max-w-[330px] lg:max-w-[420px]">
              <SmartImage
                src={siteImage('home/wishlist-rack.webp')}
                alt="White and black SINETERO hoodies on a clothing rail"
                priority
                highRes
                className="!object-contain object-bottom"
              />
            </div>
          </div>
        </section>

        <div className="border-t-4 border-gold">
          <div className="mx-auto max-w-wrap px-4 pb-16 pt-6 md:px-10 lg:px-16 xl:px-28">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <h2 className="flex items-center gap-3 font-display text-xl font-extrabold text-ink">
                Saved Items
                <span className="rounded-lg bg-[#FFF0C7] px-3 py-0.5 text-sm text-gold">
                  {items.length}
                </span>
              </h2>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-full border border-border bg-white px-4 py-2 text-xs font-bold text-muted transition-colors hover:border-rose-300 hover:text-rose-600"
                >
                  Clear All
                </button>
              )}
            </div>

            {loading ? (
              <div className="flex justify-center py-24">
                <Loader2 className="h-8 w-8 animate-spin text-gold" aria-label="Loading" />
              </div>
            ) : items.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:gap-6 2xl:grid-cols-5">
                {items.map((product) => (
                  <ShopProductCard
                    key={product.id}
                    product={product}
                    isWishlisted
                    onToggleWishlist={remove}
                  />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center md:py-10">
                <div className="relative mx-auto aspect-[1100/778] w-56 md:w-72">
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-2 left-0 right-0 h-8 rounded-[100%] bg-[#FFF0C7]"
                  />
                  <SmartImage
                    src={siteImage('home/wishlist-bags.webp')}
                    alt=""
                    highRes
                    className="!object-contain"
                  />
                </div>

                <h3 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
                  Your Wishlist is Empty
                </h3>
                <p className="mx-auto mt-3 max-w-xl leading-relaxed text-muted md:text-lg">
                  You haven&apos;t saved any streetwear drops yet. Explore our newest collections and
                  tap the heart icon on any product to save it here.
                </p>
                <Link
                  prefetch={false}
                  href="/shop"
                  className="group mt-7 inline-flex items-center gap-3 rounded-xl bg-ink px-9 py-4 font-bold text-white shadow-[0_5px_0_0_#FDB714] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_0_0_#FDB714]"
                >
                  <ShoppingBag className="h-5 w-5" />
                  Explore Collection
                </Link>
              </div>
            )}

            {!loading && items.length === 0 && (
              <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
                {PERKS.map(([Icon, title, detail]) => (
                  <li
                    key={title}
                    className="flex items-center gap-5 rounded-2xl border border-border bg-white p-5 shadow-soft"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-[#EE9209]">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span>
                      <span className="block font-extrabold text-ink">{title}</span>
                      <span className="mt-0.5 block text-sm text-muted">{detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  )
}
