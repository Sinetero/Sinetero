'use client'

import Image from 'next/image'
import { imagekitImageLoader } from '@/lib/imagekitImage'

// Fills its (relative) parent. Local files and ImageKit URLs both work.
export default function SmartImage({
  src,
  alt = '',
  className = '',
  sizes = '100vw',
  priority,
  highRes,
}) {
  const local = !src || src.startsWith('/') || src.endsWith('.svg')
  // Wide banners are cropped to fill tall boxes, so they need every pixel of the
  // original: ask ImageKit for it at high quality instead of a screen-width copy.
  const full = highRes && !local && src.includes('ik.imagekit.io') && !src.includes('?')

  return (
    <Image
      src={full ? `${src}?tr=w-2560,q-92,c-at_max` : src || '/images/fallback.svg'}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loader={imagekitImageLoader}
      unoptimized={local || full}
      className={`object-cover ${className}`}
    />
  )
}
