import { SITE_URL } from '@/lib/seo'

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/checkout',
          '/orders',
          '/profile',
          '/account',
          '/login',
          '/wishlist',
          '/reset-password',
          '/*?search=',
        ],
      },
      // Aggressive SEO/scraper bots that add traffic but no customers.
      {
        userAgent: [
          'AhrefsBot',
          'SemrushBot',
          'MJ12bot',
          'DotBot',
          'PetalBot',
          'Bytespider',
          'DataForSeoBot',
        ],
        disallow: '/',
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
