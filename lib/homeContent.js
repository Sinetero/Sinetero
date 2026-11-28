import { siteImage } from './assets'
// Default landing page content. Everything here can be overridden from the admin
// dashboard (Hero Section, Homepage Sections, Categories, Instagram Feed).
// To use your own photos without the dashboard, drop them into public/images
// and change the paths below.

export const DEFAULT_HERO_TEXT = {
  eyebrow: 'SINETERO',
  headline_top: 'Modern Streetwear for',
  headline_accent: 'Everyone',
  subtitle: 'Premium hoodies, sweatshirts and more — where comfort meets contemporary style.',
  button_text: 'Shop Now',
  button_link: '/shop',
  secondary_button_text: 'Explore Collections',
  secondary_button_link: '/shop',
}

export const DEFAULT_HERO_IMAGE = siteImage('home/hero-hd.webp')

export const DEFAULT_HOME_SECTIONS = {
  featured: {
    eyebrow: 'Featured Collection',
    headline_top: 'Signature',
    headline_accent: 'Hoodies',
    text: 'Modern fits, bold designs and premium comfort for every season.',
    button_text: 'Explore Collection',
    button_link: '/shop?category=hoodies',
    image_url: siteImage('home/featured.webp'),
  },
  season: {
    eyebrow: 'New Season',
    headline_top: 'Winter',
    headline_accent: 'Collection',
    text: 'Stay warm, stylish and ready for the season ahead.',
    button_text: 'Shop the Collection',
    button_link: '/shop?category=sweatshirts',
    image_url: siteImage('home/winter.webp'),
  },
  story: {
    eyebrow: 'Our Story',
    headline_top: 'More Than',
    // In this section only the last word of the second line is highlighted.
    headline_accent: 'Just Clothing',
    text: 'SINETERO is a modern streetwear brand built for comfort, style and everyday confidence. We create versatile apparel that fits your lifestyle — simple, durable and timeless.',
    button_text: 'Read Our Story',
    button_link: '/about',
    image_url: siteImage('home/story.webp'),
  },
}

export const FEATURE_TILES = [
  {
    title: 'Premium Cotton',
    text: 'Soft, breathable and skin-friendly.',
    image: siteImage('home/tile-cotton.webp'),
  },
  {
    title: 'All-Day Comfort',
    text: 'Lightweight, flexible and easy to wear.',
    image: siteImage('home/tile-comfort.webp'),
  },
  {
    title: 'Durable Quality',
    text: 'Built to last, season after season.',
    image: siteImage('home/tile-quality.webp'),
  },
]

export const DEFAULT_INSTAGRAM_IMAGES = [
  { id: 'ig-1', image_url: siteImage('home/instagram-1.webp') },
  { id: 'ig-2', image_url: siteImage('home/instagram-2.webp') },
  { id: 'ig-3', image_url: siteImage('home/instagram-3.webp') },
]

export const NEWSLETTER_IMAGE = siteImage('home/newsletter.webp')
export const FOOTER_IMAGE = siteImage('home/footer.webp')
export const PAGE_BANNER_IMAGE = '/images/home/page-banner.svg'
