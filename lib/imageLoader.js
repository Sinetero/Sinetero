import { imagekitImageLoader } from './imagekitImage'

/**
 * Global next/image loader (see `images.loaderFile` in next.config.js).
 *
 * Every <Image> that doesn't pass its own `loader` goes through this instead of
 * Vercel's image optimizer, so image resizing never counts against Vercel's
 * Image Optimization quota:
 *  - ImageKit / legacy Cloudinary URLs are resized by those services
 *    (see imagekitImageLoader).
 *  - Everything else (local /public files, Supabase storage, Unsplash) is
 *    served as-is. Local files are already pre-compressed WebP.
 */
export default function globalImageLoader(props) {
  return imagekitImageLoader(props)
}
