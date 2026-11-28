// Everything on the About page that can be edited at /admin/about-section. It is
// saved in settings.announcements.about_page. This one description drives the
// page defaults, the dashboard form and the checks made before saving.
import { siteImage } from './assets'
import {
  area,
  cleanSections,
  fixed,
  image,
  link,
  list,
  readSections,
  text,
  toggle,
} from './contentSchema'
import { FEATURE_TILES } from './homeContent'

const heading = [
  text('eyebrow', 'Small label'),
  text('title', 'Heading'),
  text('accent', 'Yellow part of heading'),
]

export const ABOUT_SECTIONS = [
  {
    key: 'hero',
    title: 'Top Banner',
    fields: [
      image('image', 'Banner photo', 'A wide photo with the products on the right.'),
      text('eyebrow', 'Small label'),
      text('title', 'Heading, first line'),
      text('title_second', 'Heading, second line'),
      text('accent', 'Yellow word'),
      area('text', 'Text under the heading', 220),
      fixed('promises', 'Three points', 'Point', [text('title', 'Text', 30)]),
      text('button_text', 'Yellow button text', 30),
      link('button_link', 'Yellow button link'),
      text('story_button', 'Second button text', 30, 'It scrolls down to the story.'),
    ],
  },
  {
    key: 'stats',
    title: 'Number Cards',
    fields: [
      list(
        'items',
        'Cards',
        'Card',
        4,
        [text('value', 'Big text', 20), text('label', 'Small text', 40)],
        'Type {products}, {categories}, {sizes}, {payment} or {free_shipping} to show the current figure. With no cards, these facts are shown automatically.'
      ),
    ],
  },
  {
    key: 'story',
    title: 'Our Story',
    fields: [
      image('image', 'Story photo'),
      text('eyebrow', 'Small label'),
      text('title', 'Heading'),
      text('accent', 'Yellow part of heading'),
      area('paragraph_one', 'First paragraph', 600),
      area('paragraph_two', 'Second paragraph', 600),
      fixed('points', 'Three highlights', 'Highlight', [
        text('first', 'First line', 24),
        text('second', 'Second line', 24),
      ]),
    ],
  },
  {
    key: 'purpose',
    title: 'Mission and Vision',
    fields: [
      fixed('cards', 'Two cards', 'Card', [
        text('title', 'Title', 40),
        area('text', 'Text', 260),
        image('image', 'Picture in the corner'),
      ]),
    ],
  },
  {
    key: 'values',
    title: 'Our Values',
    fields: [
      ...heading,
      image('image', 'Photo on the first card'),
      fixed('items', 'Four values', 'Value', [
        text('title', 'Title', 40),
        area('text', 'Text', 160),
      ]),
    ],
  },
  {
    key: 'fabric',
    title: 'Fabric and Finish',
    fields: [
      ...heading,
      fixed('tiles', 'Three photo tiles', 'Tile', [
        text('title', 'Title', 40),
        text('text', 'Text', 90),
        image('image', 'Photo'),
      ]),
    ],
  },
  {
    key: 'categories',
    title: 'Shop by Category',
    note: 'The category cards come from Categories in the dashboard.',
    fields: [...heading, text('button_text', 'Button text', 30)],
  },
  {
    key: 'sustainability',
    title: 'Sustainability',
    fields: [
      image('image', 'Photo'),
      ...heading,
      area('text', 'Text', 320),
      list('tips', 'Care tips', 'Tip', 6, [text('text', 'Tip', 90)]),
    ],
  },
  {
    key: 'perks',
    title: 'Why Shop With Us',
    fields: [
      fixed('items', 'Four points', 'Point', [
        text('title', 'Title', 30),
        text(
          'detail',
          'Text',
          60,
          'Left empty, the first two show your live free shipping amount and payment options.'
        ),
      ]),
    ],
  },
  {
    key: 'closing',
    title: 'Closing Banner',
    fields: [
      image('image', 'Product photo', 'Use a picture with the background removed.'),
      text('eyebrow', 'Small label'),
      text('title', 'Heading, first line'),
      text('accent', 'Yellow word'),
      text('title_end', 'Word after the yellow word', 20),
      area('text', 'Text', 200),
      text('button_text', 'Button text', 30),
      link('button_link', 'Button link'),
      toggle('show_instagram', 'Show the Instagram button'),
      fixed('points', 'Three points', 'Point', [text('title', 'Text', 30)]),
    ],
  },
  {
    key: 'seo',
    title: 'Google Search Text',
    alwaysShown: true,
    note: 'Used for the browser tab and search results.',
    fields: [text('title', 'Page title', 70), area('description', 'Description', 170)],
  },
]

const titles = (values) => values.map((title) => ({ title }))

export const DEFAULT_ABOUT = {
  hero: {
    image: siteImage('home/about-hero.webp'),
    eyebrow: 'About SINETERO',
    title: 'The Story',
    title_second: 'Behind',
    accent: 'Sinetero',
    text: 'A modern streetwear brand built for everyday people — blending comfort, quality and contemporary style.',
    promises: titles(['Quality First', 'Everyday Comfort', 'Timeless Style']),
    button_text: 'Explore Collection',
    button_link: '/shop',
    story_button: 'Our Story',
  },
  stats: { items: [] },
  story: {
    image: siteImage('home/story.webp'),
    eyebrow: 'Our Story',
    title: 'More than',
    accent: 'just clothing.',
    paragraph_one:
      'SINETERO is a modern streetwear brand built for comfort, style and everyday confidence. We create versatile apparel that fits your lifestyle.',
    paragraph_two:
      'Simple, durable and timeless: premium hoodies, sweatshirts, jackets and essentials designed to be worn season after season.',
    points: [
      { first: 'Premium', second: 'Cotton' },
      { first: 'Versatile', second: '& Durable' },
      { first: 'Sizes', second: 'S to XXL' },
    ],
  },
  purpose: {
    cards: [
      {
        title: 'Our Mission',
        text: 'To make everyday streetwear that feels good, looks sharp and fits real life, from the morning commute to a night out.',
        image: siteImage('home/about-mountain.webp'),
      },
      {
        title: 'Our Vision',
        text: 'To become the hoodie people reach for first: a brand known for comfort, clean design and confidence you can wear.',
        image: siteImage('home/about-stack.webp'),
      },
    ],
  },
  values: {
    eyebrow: 'What we stand for',
    title: 'Our',
    accent: 'Values',
    image: siteImage('home/shop-hoodies.webp'),
    items: [
      {
        title: 'Comfort First',
        text: 'If it is not comfortable enough to wear all day, it is not ready.',
      },
      {
        title: 'Made to Last',
        text: 'Solid fabrics and careful stitching, so pieces stay in rotation.',
      },
      {
        title: 'For Everyone',
        text: 'Simple, versatile fits that work with the way you already dress.',
      },
      {
        title: 'Bold, Not Loud',
        text: 'Strong colours and a signature mark, without trying too hard.',
      },
    ],
  },
  fabric: {
    eyebrow: 'Fabric and finish',
    title: 'What goes into',
    accent: 'every piece',
    tiles: FEATURE_TILES.map(({ title, text: line, image: photo }) => ({
      title,
      text: line,
      image: photo,
    })),
  },
  categories: {
    eyebrow: 'Explore',
    title: 'Shop by',
    accent: 'Category',
    button_text: 'View All Categories',
  },
  sustainability: {
    image: siteImage('home/tile-comfort.webp'),
    eyebrow: 'Sustainability',
    title: 'Wear it longer,',
    accent: 'waste less',
    text: 'The most responsible garment is one you keep wearing. We design durable, timeless pieces, and a little care helps them go even further.',
    tips: [
      { text: 'Wash cold, inside out, with similar colours' },
      { text: 'Skip the bleach and do not iron over prints' },
      { text: 'Dry in shade so colours stay rich for longer' },
    ],
  },
  perks: {
    items: [
      { title: 'Free Shipping', detail: '' },
      { title: 'Secure Checkout', detail: '' },
      { title: 'Premium Quality', detail: 'Comfort that lasts' },
      { title: 'Order Tracking', detail: 'Follow your parcel any time' },
    ],
  },
  closing: {
    image: siteImage('home/signature-hoodie.webp'),
    eyebrow: 'The SINETERO Collection',
    title: 'Find your',
    accent: 'SINETERO',
    title_end: 'fit',
    text: 'Explore the collection and pick the colour that feels like you.',
    button_text: 'Shop Now',
    button_link: '/shop',
    show_instagram: true,
    points: titles(['Premium Fabric', 'Everyday Comfort', 'Versatile Style']),
  },
  seo: {
    title: 'About Us | SINETERO',
    description:
      'The story behind SINETERO: modern streetwear built for comfort, style and everyday confidence.',
  },
}

// Story text saved by the earlier, smaller form.
function earlierStory(old) {
  if (!old) return undefined
  const pick = (value) => value || undefined
  return {
    story: {
      image: pick(old.image_url),
      eyebrow: pick(old.eyebrow),
      title: pick(old.headline_top),
      accent: pick(old.headline_bottom),
      paragraph_one: pick(old.paragraph_one),
      paragraph_two: pick(old.paragraph_two),
    },
  }
}

// The page content: what is saved in the dashboard over the defaults.
export function readAboutPage(settings) {
  const announcements = settings?.announcements
  const saved = announcements?.about_page || earlierStory(announcements?.about_section)
  return readSections(ABOUT_SECTIONS, saved, DEFAULT_ABOUT)
}

export const cleanAboutPage = (input) => cleanSections(ABOUT_SECTIONS, input, DEFAULT_ABOUT)
