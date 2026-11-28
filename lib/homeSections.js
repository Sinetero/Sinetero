// Everything on the home page that is edited at /admin/home-sections. It is saved
// in settings.announcements.home_sections. The top banner's own words and slides,
// testimonials, Instagram photos, videos and the announcement bar have their own tabs.
import { siteImage } from './assets'
import { cleanSections, fixed, image, link, area, readSections, text } from './contentSchema'
import { DEFAULT_HOME_SECTIONS, FEATURE_TILES, NEWSLETTER_IMAGE } from './homeContent'

const banner = [
  image('image_url', 'Banner photo'),
  text('eyebrow', 'Small label', 40),
  text('headline_top', 'Heading, first line', 40),
  text('headline_accent', 'Heading, yellow part', 40),
  area('text', 'Text', 300),
  text('button_text', 'Button text', 30),
  link('button_link', 'Button link'),
]

const heading = [text('title', 'Heading', 60), text('link_label', 'Link on the right', 40)]

export const HOME_SECTIONS = [
  {
    key: 'hero_extras',
    title: 'Three Points under the Buttons',
    alwaysShown: true,
    note: 'The same three points are shown on every banner.',
    fields: [
      fixed('points', 'Three points under the buttons', 'Point', [
        text('title', 'Title', 24),
        text('detail', 'Text', 24),
      ]),
    ],
  },
  {
    key: 'trust',
    title: 'Strip under Banner',
    fields: [
      fixed('items', 'Four points', 'Point', [
        text('title', 'Title', 30),
        text(
          'detail',
          'Text',
          60,
          'Left empty, the first and third show your live free shipping amount and payment options.'
        ),
      ]),
    ],
  },
  {
    key: 'categories',
    title: 'Categories',
    note: 'The category cards come from Categories in the dashboard.',
    fields: heading,
  },
  { key: 'featured', title: 'First Banner', fields: banner },
  {
    key: 'best_sellers',
    title: 'Best Sellers',
    note: 'Shows your featured products, or the newest ones if none is featured.',
    fields: heading,
  },
  {
    key: 'tiles',
    title: 'Photo Tiles',
    fields: [
      fixed('items', 'Three tiles', 'Tile', [
        text('title', 'Title', 40),
        text('text', 'Text', 90),
        image('image', 'Photo'),
      ]),
    ],
  },
  { key: 'season', title: 'Second Banner', fields: banner },
  {
    key: 'story',
    title: 'Our Story',
    // The last word of the second line is the yellow one here.
    note: 'The last word of the second heading line is shown in yellow.',
    fields: banner,
  },
  {
    key: 'reviews',
    title: 'Product Reviews',
    note: 'Shows approved product reviews. It stays hidden while there are none.',
    fields: heading,
  },
  {
    key: 'instagram',
    title: 'Instagram Heading',
    note: 'The photos are in the Instagram Feed tab.',
    fields: [
      text('title', 'Heading', 60),
      text('text', 'Text', 120),
      text('button_text', 'Button text', 30),
    ],
  },
  {
    key: 'newsletter',
    title: 'Newsletter',
    fields: [
      image('image', 'Picture', 'Use a picture with the background removed.'),
      text('title', 'Heading', 60),
      area('text', 'Text', 200),
      text('button_text', 'Button text', 24),
    ],
  },
]

export const DEFAULT_HOME = {
  ...DEFAULT_HOME_SECTIONS,
  hero_extras: {
    points: [
      { title: 'Fast Delivery', detail: 'Across India' },
      { title: 'Secure Payment', detail: '100% Safe' },
      { title: 'Order Tracking', detail: 'Any time' },
    ],
  },
  trust: {
    items: [
      { title: 'Free Shipping', detail: '' },
      { title: 'Premium Quality', detail: 'Comfort that lasts' },
      { title: 'Secure Checkout', detail: '' },
      { title: 'Order Tracking', detail: 'Follow your parcel' },
    ],
  },
  categories: { title: 'Shop by Category', link_label: 'View All Categories' },
  best_sellers: { title: 'Best Sellers', link_label: 'View All Products' },
  tiles: {
    items: FEATURE_TILES.map(({ title, text: line, image: photo }) => ({
      title,
      text: line,
      image: photo,
    })),
  },
  reviews: { title: 'What Our Customers Say', link_label: 'Shop Their Picks' },
  instagram: {
    title: 'Follow Us on Instagram',
    text: 'Style inspiration, new drops, and behind-the-scenes.',
    button_text: 'Follow Us',
  },
  newsletter: {
    image: NEWSLETTER_IMAGE,
    title: 'Stay in the Loop',
    text: 'Subscribe to our newsletter and be the first to know about new collections and updates.',
    button_text: 'Subscribe',
  },
}

// Edited in the Hero Section tab; the rest in the Homepage Sections tab.
export const HERO_SECTIONS = HOME_SECTIONS.filter((section) => section.key === 'hero_extras')
export const PAGE_SECTIONS = HOME_SECTIONS.filter((section) => section.key !== 'hero_extras')

export const readHomeSections = (settingsRow) =>
  readSections(HOME_SECTIONS, settingsRow?.announcements?.home_sections, DEFAULT_HOME)

export const cleanHomeSections = (input) => cleanSections(PAGE_SECTIONS, input, DEFAULT_HOME)

export const cleanHeroSections = (input) => cleanSections(HERO_SECTIONS, input, DEFAULT_HOME)
