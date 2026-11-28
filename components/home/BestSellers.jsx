'use client'

import ShopProductCard from '@/app/shop/_components/ShopProductCard'
import { useWishlist } from '@/lib/useWishlist'
import SectionHeading from './SectionHeading'

// The same cards as the shop page.
export default function BestSellers({ products, content }) {
  const [wishlist, toggleWishlist] = useWishlist(products)

  if (!products.length) return null

  return (
    <section className="sn-section">
      <SectionHeading title={content.title} href="/shop" linkLabel={content.link_label} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:gap-6">
        {products.map((product) => (
          <ShopProductCard
            key={product.id}
            product={product}
            isWishlisted={!!wishlist[product.id]}
            onToggleWishlist={toggleWishlist}
          />
        ))}
      </div>
    </section>
  )
}
