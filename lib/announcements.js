// Announcement ticker defaults. It stays hidden until enabled in the dashboard.
export const DEFAULT_COUPON_TICKER = {
  is_enabled: false,
  coupon_code: 'SINETERO10',
  badge: 'CODE: SINETERO10',
  badge_theme: 'white',
  icon: 'tag',
  text: 'GET 10% OFF ON YOUR FIRST ORDER • USE CODE SINETERO10',
}

export const DEFAULT_TICKER_ITEMS = [
  {
    id: 'shipping',
    badge: 'FREE DELIVERY',
    badge_theme: 'cyan',
    icon: 'truck',
    text: 'FREE SHIPPING ON ORDERS OVER {free_shipping}',
    is_active: true,
  },
  {
    id: 'new-drop',
    badge: 'NEW COLLECTION',
    badge_theme: 'orange',
    icon: 'flame',
    text: 'THE WINTER COLLECTION IS LIVE',
    is_active: true,
  },
  {
    id: 'fabric',
    badge: 'PREMIUM COTTON',
    badge_theme: 'soft-pink',
    icon: 'sparkles',
    text: 'SOFT, DURABLE AND MADE FOR EVERY DAY',
    is_active: true,
  },
]

export const DEFAULT_ANNOUNCEMENTS_CONFIG = {
  is_enabled: false,
  items: DEFAULT_TICKER_ITEMS,
  coupon_item: DEFAULT_COUPON_TICKER,
}
