// The home page banners, edited at /admin/hero-slides and saved in
// settings.announcements.hero_banners. Each has its own photos and words.
import { area, cleanSections, image, link, list, readSections, text, toggle } from './contentSchema'
import { DEFAULT_HERO_IMAGE, DEFAULT_HERO_TEXT } from './homeContent'
import { siteImage } from './assets'

export const MAX_BANNERS = 8
export const DEFAULT_MOBILE_IMAGE = siteImage('home/hero-mobile.webp')

export const BANNER_FIELDS = [
  image('desktop_image', 'Desktop photo'),
  image('mobile_image', 'Mobile photo'),
  text('eyebrow', 'Small label', 40),
  text('headline_top', 'Heading', 60),
  text('headline_accent', 'Heading, yellow part', 30),
  area('subtitle', 'Text under the heading', 200),
  text('button_text', 'Yellow button text', 30),
  link('button_link', 'Yellow button link'),
  text('secondary_button_text', 'Second button text', 30),
  link('secondary_button_link', 'Second button link'),
  toggle('active', 'Show this banner'),
]

const SCHEMA = [
  {
    key: 'hero',
    title: 'Banners',
    fields: [list('banners', 'Banners', 'Banner', MAX_BANNERS, BANNER_FIELDS)],
  },
]

export const newBanner = () => ({
  ...DEFAULT_HERO_TEXT,
  desktop_image: DEFAULT_HERO_IMAGE,
  mobile_image: DEFAULT_MOBILE_IMAGE,
  active: true,
})

const DEFAULTS = { hero: { banners: [newBanner()] } }

// Saved banners, or ones made from what was set up before banners had their own text.
export function readHeroBanners(settingsRow, { text: oldText, slides = [] } = {}) {
  const saved = settingsRow?.announcements?.hero_banners
  if (Array.isArray(saved?.banners) && saved.banners.length) {
    return readSections(SCHEMA, { hero: saved }, DEFAULTS).hero.banners
  }

  const base = { ...newBanner(), ...(oldText || {}) }
  const photos = slides.map((slide) => slide.image_url).filter(Boolean)
  return photos.length ? photos.map((photo) => ({ ...base, desktop_image: photo })) : [base]
}

// Checks everything the admin sends before it is saved.
export function cleanHeroBanners(banners) {
  if (!Array.isArray(banners) || banners.length === 0) return { error: 'Keep at least one banner.' }
  const { page, error } = cleanSections(SCHEMA, { hero: { banners } }, DEFAULTS)
  return error ? { error } : { banners: page.hero.banners }
}
