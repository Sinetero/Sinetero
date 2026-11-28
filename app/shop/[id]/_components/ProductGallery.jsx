'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Heart, Maximize2, X } from 'lucide-react'
import { productLoaderFor } from '@/lib/imagekitImage'

function handleImageError(event) {
  const target = event.currentTarget
  const src = target.src || ''
  if (/_w(400|800|1200|1600)\.webp/.test(src)) {
    const fallbackSrc = src.replace(/_w(400|800|1200|1600)\.webp/, '')
    if (fallbackSrc !== src) {
      target.src = fallbackSrc
      return
    }
  }
  target.onerror = null
  target.src = '/images/fallback.svg'
}

export default function ProductGallery({
  images,
  productName,
  badge,
  selectedIndex,
  onSelectIndex,
  wishlisted = false,
  onToggleWishlist,
}) {
  const [internalActiveIndex, setInternalActiveIndex] = useState(0)
  const activeIndex = selectedIndex !== undefined ? selectedIndex : internalActiveIndex

  const setActiveIndex = (nextIndex) => {
    const resolved = typeof nextIndex === 'function' ? nextIndex(activeIndex) : nextIndex
    setInternalActiveIndex(resolved)
    if (onSelectIndex) {
      onSelectIndex(resolved)
    }
  }

  const [dragOffset, setDragOffset] = useState(0)
  const [zoomStyle, setZoomStyle] = useState({
    transformOrigin: 'center',
    transform: 'scale(1)',
  })
  const [isZooming, setIsZooming] = useState(false)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [lightboxZoom, setLightboxZoom] = useState(1)
  const [lightboxPan, setLightboxPan] = useState({ x: 0, y: 0 })
  const pointerStartX = useRef(null)
  const pointerDeltaX = useRef(0)
  const didDrag = useRef(false)
  const lightboxPointers = useRef(new Map())
  const pinchStartDistance = useRef(null)
  const pinchStartZoom = useRef(1)
  const pinchStartPan = useRef({ x: 0, y: 0 })
  const pinchStartFocal = useRef(null)
  const singlePointerStart = useRef(null)
  const singlePointerStartPan = useRef({ x: 0, y: 0 })
  const didLightboxMove = useRef(false)
  const lastTapAt = useRef(0)
  const thumbnailRefs = useRef([])
  const thumbnailsContainerRef = useRef(null)

  // Ensure we have at least one image to display
  const displayImages = images.length > 0 ? images : ['/images/fallback.svg']
  const hasMultipleImages = displayImages.length > 1

  // Auto-scroll active thumbnail into view whenever activeIndex changes
  useEffect(() => {
    const container = thumbnailsContainerRef.current
    const activeThumb = thumbnailRefs.current[activeIndex]
    if (!container || !activeThumb) return

    // If on mobile (horizontal scrolling)
    if (container.scrollWidth > container.clientWidth) {
      const containerRect = container.getBoundingClientRect()
      const thumbRect = activeThumb.getBoundingClientRect()
      const scrollOffset =
        thumbRect.left -
        containerRect.left -
        container.clientWidth / 2 +
        activeThumb.clientWidth / 2
      container.scrollBy({ left: scrollOffset, behavior: 'smooth' })
    } else if (container.scrollHeight > container.clientHeight) {
      // Desktop vertical scrolling
      const containerRect = container.getBoundingClientRect()
      const thumbRect = activeThumb.getBoundingClientRect()
      const scrollOffset =
        thumbRect.top -
        containerRect.top -
        container.clientHeight / 2 +
        activeThumb.clientHeight / 2
      container.scrollBy({ top: scrollOffset, behavior: 'smooth' })
    }
  }, [activeIndex])

  useEffect(() => {
    if (selectedIndex === undefined) {
      setInternalActiveIndex(0)
    }
    setDragOffset(0)
    setIsZooming(false)
    setIsLightboxOpen(false)
    setLightboxZoom(1)
    setLightboxPan({ x: 0, y: 0 })
  }, [images])

  useEffect(() => {
    if (!isLightboxOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false)
      } else if (event.key === 'ArrowLeft') {
        showPrevious()
      } else if (event.key === 'ArrowRight') {
        showNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isLightboxOpen, displayImages.length])

  const showPrevious = () => {
    setActiveIndex((index) => (index === 0 ? displayImages.length - 1 : index - 1))
  }

  const showNext = () => {
    setActiveIndex((index) => (index === displayImages.length - 1 ? 0 : index + 1))
  }

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    pointerStartX.current = event.clientX
    pointerDeltaX.current = 0
    didDrag.current = false
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }

  const handlePointerMove = (event) => {
    if (pointerStartX.current === null) return
    const deltaX = event.clientX - pointerStartX.current
    pointerDeltaX.current = deltaX
    if (Math.abs(deltaX) > 6) {
      didDrag.current = true
    }
    if (hasMultipleImages) {
      setDragOffset(deltaX)
    }
  }

  const handlePointerUp = (event) => {
    if (
      event.currentTarget.releasePointerCapture &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (pointerStartX.current === null) return
    const swipeThreshold = Math.min(80, event.currentTarget.clientWidth * 0.16)
    const deltaX = pointerDeltaX.current

    if (deltaX > swipeThreshold) {
      showPrevious()
    } else if (deltaX < -swipeThreshold) {
      showNext()
    }

    pointerStartX.current = null
    pointerDeltaX.current = 0
    setDragOffset(0)
  }

  const handlePointerCancel = () => {
    pointerStartX.current = null
    pointerDeltaX.current = 0
    setDragOffset(0)
  }

  const handleMouseMove = (event) => {
    if (window.innerWidth < 768) return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((event.clientX - left) / width) * 100))
    const y = Math.max(0, Math.min(100, ((event.clientY - top) / height) * 100))

    setIsZooming(true)
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: 'scale(1.45)',
    })
  }

  const handleMouseLeave = () => {
    setIsZooming(false)
    setZoomStyle({
      transformOrigin: 'center',
      transform: 'scale(1)',
    })
  }

  const openMobileLightbox = () => {
    if (didDrag.current) return
    setIsLightboxOpen(true)
  }

  return (
    <div className="flex w-full flex-col items-center gap-3 md:flex-row md:items-start md:justify-center md:gap-5">
      {/* Thumbnails: a column on larger screens, a row under the photo on phones */}
      {displayImages.length > 1 && (
        <div
          ref={thumbnailsContainerRef}
          className="no-scrollbar order-2 flex w-full shrink-0 gap-2.5 overflow-x-auto p-0.5 md:order-1 md:max-h-[550px] md:w-[84px] md:flex-col md:gap-4 md:overflow-y-auto xl:max-h-[600px] xl:w-[104px] 2xl:max-h-[650px]"
        >
          {displayImages.map((img, index) => {
            const isActive = activeIndex === index
            return (
              <button
                key={index}
                ref={(el) => {
                  thumbnailRefs.current[index] = el
                }}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Select image ${index + 1}`}
                aria-pressed={isActive}
                className={`relative aspect-[7/8] w-[72px] shrink-0 overflow-hidden rounded-xl border-2 bg-white p-0.5 transition-colors md:w-full ${
                  isActive ? 'border-gold-bright' : 'border-transparent hover:border-border'
                }`}
              >
                <span className="relative block h-full w-full overflow-hidden rounded-lg">
                  <Image
                    src={img}
                    alt={`Thumbnail ${index + 1}`}
                    fill
                    loader={productLoaderFor(img)}
                    sizes="120px"
                    loading={index === 0 ? 'eager' : 'lazy'}
                    onError={handleImageError}
                    className="object-cover object-top"
                  />
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* Main photo: sized so that it fits on a laptop screen */}
      <div className="relative order-1 aspect-[4/5] w-full max-w-[460px] select-none overflow-hidden rounded-2xl border border-border bg-white shadow-soft md:order-2 md:min-w-0 md:flex-1 lg:w-[440px] lg:max-w-none lg:flex-none xl:w-[480px] 2xl:w-[520px]">
        {badge && (
          <span className="pointer-events-none absolute left-4 top-4 z-20 rounded-full bg-gold px-5 py-2 text-xs font-extrabold uppercase tracking-wide text-ink shadow-soft">
            {badge}
          </span>
        )}

        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-label="View full screen"
          className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-ink/85 text-white transition-colors hover:bg-ink"
        >
          <Maximize2 className="h-5 w-5" />
        </button>

        <div
          className="relative z-[1] h-full w-full cursor-zoom-in"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onClick={openMobileLightbox}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <div
            className={`flex h-full will-change-transform ${
              dragOffset === 0 ? 'transition-transform duration-300 ease-out' : ''
            }`}
            style={{ transform: `translateX(calc(-${activeIndex * 100}% + ${dragOffset}px))` }}
          >
            {displayImages.map((img, index) => (
              <div key={`${img}-${index}`} className="relative h-full w-full min-w-full">
                <Image
                  src={img}
                  alt={`${productName} - Image ${index + 1}`}
                  fill
                  loader={productLoaderFor(img)}
                  sizes="(min-width: 500px) 520px, 100vw"
                  priority={index === 0}
                  style={activeIndex === index ? zoomStyle : undefined}
                  loading={index === 0 ? undefined : 'lazy'}
                  onError={handleImageError}
                  className={`h-full w-full object-cover object-top transition-transform ease-out ${
                    isZooming && activeIndex === index ? 'duration-100' : 'duration-300'
                  }`}
                  draggable={false}
                />
              </div>
            ))}
          </div>
        </div>

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-card transition-colors hover:bg-gold"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next image"
              className="absolute right-4 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-card transition-colors hover:bg-gold"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 rounded-full bg-ink/60 px-3 py-2">
              {displayImages.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Jump to image ${index + 1}`}
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${
                    activeIndex === index ? 'bg-gold-bright' : 'bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {onToggleWishlist && (
          <button
            type="button"
            onClick={onToggleWishlist}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            aria-pressed={wishlisted}
            className={`absolute bottom-4 right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full shadow-card transition-colors ${
              wishlisted ? 'bg-gold text-ink' : 'bg-white text-ink hover:bg-gold'
            }`}
          >
            <Heart className={`h-6 w-6 ${wishlisted ? 'fill-ink' : ''}`} />
          </button>
        )}
      </div>

      {/* Lightbox Modal (for full zoom) */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-[100000] bg-black/95 flex flex-col justify-between"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <span className="text-white text-sm font-semibold">
              {productName} ({activeIndex + 1}/{displayImages.length})
            </span>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center p-4">
            <Image
              src={displayImages[activeIndex]}
              alt={productName}
              fill
              loader={productLoaderFor(displayImages[activeIndex])}
              className="object-contain"
              onError={handleImageError}
            />

            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={showPrevious}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          <div className="flex justify-center gap-2 py-4 border-t border-white/10 overflow-x-auto px-4">
            {displayImages.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveIndex(i)}
                className={`relative w-12 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                  activeIndex === i ? 'border-[#FDB714]' : 'border-transparent opacity-60'
                }`}
              >
                <Image src={img} alt="Thumb" fill className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
