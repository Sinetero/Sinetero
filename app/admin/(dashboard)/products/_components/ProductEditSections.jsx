'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Save } from 'lucide-react'

import ProductForm from './ProductForm'
import ProductInfoEditor from './ProductInfoEditor'
import { ProductVariantsEditor } from './ProductVariantsEditor'
import { ProductImagesEditor } from './ProductImagesEditor'

export default function ProductEditSections({
  product,
  categories,
  otherProducts,
  information,
  variants,
  images,
  initialJustCreated = false,
}) {
  const [colorName, setColorName] = useState(product.color_name)
  const liveProduct = { ...product, color_name: colorName }

  return (
    <div className="space-y-6">
      {/* ─── 1. Main Core Form (Basic Info, Status, Badges, Prices, Colors, Size Chart, SEO) ─── */}
      <ProductForm
        product={liveProduct}
        categories={categories}
        otherProducts={otherProducts}
        initialJustCreated={initialJustCreated}
        hideBottomBar={true}
        onColorsChange={setColorName}
        initialInformation={information}
      />

      {/* ─── 2 & 3. Size Options and Product Images Side-by-Side (Desktop 2-col, Mobile stacked) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left Column: Size Options */}
        <div className="bg-white rounded-xl border border-stone-200/90 shadow-2xs p-4 sm:p-5 space-y-4 min-w-0">
          <ProductVariantsEditor
            productId={product.id}
            variants={variants}
            colorName={colorName}
            audience={product.audience}
          />
        </div>

        {/* Right Column: Product Images */}
        <div className="bg-white rounded-xl border border-stone-200/90 shadow-2xs p-4 sm:p-5 space-y-4 min-w-0">
          <ProductImagesEditor product={liveProduct} images={images} />
        </div>
      </div>

      {/* ─── 4. Specifications & Additional Information ─── */}
      <ProductInfoEditor
        productId={product.id}
        initialItems={information.filter(
          (item) => item.label !== 'Key Feature' && item.label !== 'Feature'
        )}
      />

      {/* ─── 5. Save bar for the details form ─── */}
      <div className="sticky bottom-3 z-30 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
        <p className="text-center text-sm font-semibold text-muted sm:mr-auto sm:pl-2 sm:text-left">
          Sizes, photos and extra details are saved in their own sections.
        </p>
        <Link
          href="/admin/products"
          className="flex h-11 items-center justify-center rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink hover:border-ink"
        >
          All Products
        </Link>
        <button
          type="submit"
          form="product-form"
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
        >
          <Save className="h-4 w-4" />
          Update Product
        </button>
      </div>
    </div>
  )
}
