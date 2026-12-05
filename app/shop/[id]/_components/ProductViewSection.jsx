'use client'

import React, { useState, useMemo, useRef } from 'react'
import ProductBreadcrumbBar from './ProductBreadcrumbBar'
import ProductGallery from './ProductGallery'
import ProductDetailActions from './ProductDetailActions'
import ProductTabsSection from './ProductTabsSection'

export default function ProductViewSection({
  product,
  images,
  variants,
  information = [],
  categoryName,
  categoryId = 'hoodies',
  sizeChart = null,
  sizeGuide = null,
  reviews = [],
  currentUser = null,
  shipping = {},
}) {
  const uniqueColors = product.colors || []

  const [selectedColor, setSelectedColor] = useState(uniqueColors[0]?.name || '')
  const [wishlisted, setWishlisted] = useState(false)
  const wishlistRef = useRef(null)

  const [galleryIndex, setGalleryIndex] = useState(0)

  // Clean flat list of image URLs
  const allImageUrls = useMemo(() => {
    if (images && images.length > 0) {
      return images.map((img) => img.image_url)
    }
    return ['/images/fallback.svg']
  }, [images])

  // Gallery for the selected color only. If this product doesn't tag any
  // image with that color (e.g. no per-color photos were uploaded), fall
  // back to the full gallery rather than showing an empty one.
  const displayedImageUrls = useMemo(() => {
    if (!selectedColor || !images || images.length === 0) return allImageUrls

    const normalizedColor = selectedColor.toLowerCase().trim()
    const colorMatches = images
      .filter((img) => img.color_name?.toLowerCase().trim() === normalizedColor)
      .map((img) => img.image_url)

    return colorMatches.length > 0 ? colorMatches : allImageUrls
  }, [images, allImageUrls, selectedColor])

  // Handle color change — the gallery itself is filtered to this color via
  // displayedImageUrls above, so just reset the slider back to the first image.
  const handleColorChange = (colorName) => {
    setSelectedColor(colorName)
    setGalleryIndex(0)
  }

  // Combine information into specifications if not provided
  const combinedSpecs = useMemo(() => {
    if (product.specifications && product.specifications.length > 0) {
      return product.specifications
    }
    if (information && information.length > 0) {
      return information
    }
    return []
  }, [product.specifications, information])

  return (
    <div className="w-full">
      {/* 1. Breadcrumbs & Social Share Row */}
      <ProductBreadcrumbBar
        categoryName={categoryName}
        categoryId={categoryId}
        productName={product.name}
      />

      {/* 2. Main Product Showcase (Left: Gallery, Right: Details) */}
      <div className="grid w-full grid-cols-1 items-start gap-7 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10 xl:gap-14">
        {/* Left Column: Vertical Gallery & Showcase */}
        <div className="w-full">
          <ProductGallery
            images={displayedImageUrls}
            productName={product.name}
            badge={product.badge || undefined}
            selectedIndex={galleryIndex}
            onSelectIndex={(newIdx) => setGalleryIndex(newIdx)}
            wishlisted={wishlisted}
            onToggleWishlist={() => wishlistRef.current?.()}
          />
        </div>

        {/* Right Column: Product Info & Actions */}
        <div className="w-full">
          <ProductDetailActions
            product={{
              id: product.id,
              name: product.name,
              badge: product.badge,
              rating: product.rating,
              review_count: product.review_count,
              sold_count: product.sold_count,
              short_description: product.short_description,
              image_url: allImageUrls[0],
              category_name: categoryName,
              colors: uniqueColors,
              variants: variants,
              sizeChart: sizeChart,
              sizeGuide: sizeGuide,
            }}
            selectedColor={selectedColor}
            onColorChange={handleColorChange}
            shipping={shipping}
            wishlistRef={wishlistRef}
            onWishlistChange={setWishlisted}
          />
        </div>
      </div>

      {/* 3. Tabs: details, fabric and care, delivery, reviews */}
      <ProductTabsSection
        productId={product.id}
        productName={product.name}
        description={product.description || undefined}
        features={product.features}
        specifications={combinedSpecs}
        reviews={reviews}
        shipping={shipping}
        currentUser={currentUser}
      />
    </div>
  )
}
