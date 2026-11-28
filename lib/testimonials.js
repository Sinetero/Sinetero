// The home page testimonials, edited at /admin/testimonials and saved in
// settings.announcements.testimonials. Shared by the page, the form and the save.

export const MAX_TESTIMONIALS = 12
export const TESTIMONIAL_LIMITS = { title: 60, name: 60, place: 60, text: 400, image: 500 }
export const DEFAULT_TESTIMONIAL_TITLE = 'Testimonials'

const clean = (value, max) =>
  String(value ?? '')
    .trim()
    .slice(0, max)

// Only uploaded files and the site's own images may be used.
const isImage = (url) => url === '' || url.startsWith('https://') || url.startsWith('/images/')

// Returns { item } when the values are usable, otherwise { error }.
function cleanItem(input) {
  const name = clean(input?.name, TESTIMONIAL_LIMITS.name)
  const text = clean(input?.text, TESTIMONIAL_LIMITS.text)
  const image = clean(input?.image, TESTIMONIAL_LIMITS.image)
  const rating = Number(input?.rating)

  if (!name || !text) return { error: 'Every testimonial needs a name and a message.' }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: `Choose 1 to 5 stars for ${name}.` }
  }
  if (!isImage(image)) return { error: 'Photos must be uploaded files or https:// links.' }

  return {
    item: { name, text, image, rating, place: clean(input?.place, TESTIMONIAL_LIMITS.place) },
  }
}

// Checks everything the admin sends before it is saved.
export function cleanTestimonials(input) {
  const list = input?.items
  if (!Array.isArray(list) || list.length > MAX_TESTIMONIALS) {
    return { error: `Add up to ${MAX_TESTIMONIALS} testimonials.` }
  }

  const items = []
  for (const entry of list) {
    const { item, error } = cleanItem(entry)
    if (error) return { error }
    items.push(item)
  }

  return {
    testimonials: {
      title: clean(input.title, TESTIMONIAL_LIMITS.title) || DEFAULT_TESTIMONIAL_TITLE,
      items,
    },
  }
}

// What is saved in the dashboard. Nothing is built in: no entries, no section.
export function readTestimonials(settings) {
  const saved = settings?.announcements?.testimonials
  const items = Array.isArray(saved?.items)
    ? saved.items
        .slice(0, MAX_TESTIMONIALS)
        .map((entry) => cleanItem(entry).item)
        .filter(Boolean)
    : []

  return {
    title: clean(saved?.title, TESTIMONIAL_LIMITS.title) || DEFAULT_TESTIMONIAL_TITLE,
    items,
  }
}
