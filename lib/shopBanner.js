import { siteImage } from './assets'

export const MAX_BANNER_PHOTOS = 6

// Shown on the shop page until the admin saves their own photos.
export const DEFAULT_SHOP_BANNER = [
  siteImage('home/shop-hoodies.webp'),
  siteImage('home/shop-hoodies-2.webp'),
  siteImage('home/shop-hoodies-3.webp'),
]

// Only uploaded files and the site's own images may be used.
export const isBannerUrl = (url) =>
  typeof url === 'string' &&
  url.length <= 500 &&
  (url.startsWith('https://') || url.startsWith('/images/'))

// The saved photos, or the default ones when nothing usable is saved.
export function readShopBanner(settings) {
  const saved = settings?.announcements?.shop_banner
  const photos = Array.isArray(saved) ? saved.filter(isBannerUrl).slice(0, MAX_BANNER_PHOTOS) : []
  return photos.length ? photos : DEFAULT_SHOP_BANNER
}
