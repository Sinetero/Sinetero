// How large and how heavy stored images should be. Used by the dashboard uploader
// (browser) and by scripts/upload-images.mjs.

// Longest side, in pixels, worth keeping for each upload folder (last folder name).
export const MAX_EDGE = {
  'hero-slides': 2560, // full-width banners
  home: 2560,
  about: 2000,
  categories: 1600,
  lookbook: 1600,
  products: 2000,
  'size-charts': 2400, // small text must stay readable
  testimonials: 600, // small round customer photos
}
export const DEFAULT_MAX_EDGE = 2000
export const WEBP_QUALITY = 0.9
// Re-encoding is only worth it when it saves at least 10%.
export const MIN_SAVING = 0.1

export const maxEdgeFor = (folder) =>
  MAX_EDGE[
    String(folder || '')
      .split('/')
      .filter(Boolean)
      .pop()
  ] || DEFAULT_MAX_EDGE
