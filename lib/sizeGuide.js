// Everything on /size-guide, edited at /admin/size-guide and saved in
// settings.announcements.size_guide. Shared by the page, the form and the save.
import { siteImage } from './assets'
import { isImage } from './contentSchema'

export const MAX_SIZE_ROWS = 12
export const MAX_NOTE_TITLE = 60
export const MAX_NOTE = 240

// Banner and picture fields: name, label, longest text.
export const BANNER_TEXTS = [
  ['eyebrow', 'Small label', 40],
  ['title', 'Heading', 30],
  ['accent', 'Heading, yellow part', 30],
  ['subtitle', 'Text under the heading', 160],
]
export const SIZE_IMAGES = ['banner_image', 'diagram_image']

export const DEFAULT_PAGE = {
  eyebrow: 'Find your fit',
  title: 'Size',
  accent: 'Guide',
  subtitle: 'Get the right fit for ultimate comfort and style.',
  banner_image: siteImage('home/profile-duo.webp'),
  diagram_image: siteImage('home/size-guide-hoodie.webp'),
}

export const MEASUREMENTS = [
  ['chest', 'Chest (cm)'],
  ['waist', 'Waist (cm)'],
  ['sleeve', 'Sleeve (cm)'],
]

const SIZE = /^[A-Za-z0-9 +/-]{1,12}$/
// A number such as 62, or a range such as 88 - 94.
const MEASUREMENT = /^(\d{1,3}(?:\.\d)?)(?:\s*[-–]\s*(\d{1,3}(?:\.\d)?))?$/

const text = (value, max) =>
  String(value ?? '')
    .trim()
    .slice(0, max)

// Banner words and pictures; whatever was never saved keeps its default.
function readPage(saved) {
  const page = {}
  for (const [name, , max] of BANNER_TEXTS) {
    page[name] = typeof saved?.[name] === 'string' ? text(saved[name], max) : DEFAULT_PAGE[name]
  }
  for (const name of SIZE_IMAGES) {
    page[name] = isImage(saved?.[name]) ? saved[name] : DEFAULT_PAGE[name]
  }
  return page
}

// Returns { row } when the values are usable, otherwise { error }.
function cleanRow(input) {
  const size = String(input?.size ?? '').trim()
  if (!SIZE.test(size)) return { error: 'Every row needs a size name of up to 12 characters.' }

  const row = { size }
  for (const [name, label] of MEASUREMENTS) {
    const match = String(input?.[name] ?? '')
      .trim()
      .match(MEASUREMENT)
    if (!match) {
      return { error: `${label} for size ${size} must be a number or a range like 88 - 94.` }
    }
    row[name] = match[2] ? `${match[1]} – ${match[2]}` : match[1]
  }
  return { row }
}

// Checks everything the admin sends before it is saved.
export function cleanSizeGuide(input) {
  const list = input?.rows
  if (!Array.isArray(list) || list.length > MAX_SIZE_ROWS) {
    return { error: `Add up to ${MAX_SIZE_ROWS} sizes.` }
  }

  const rows = []
  const used = new Set()
  for (const item of list) {
    const { row, error } = cleanRow(item)
    if (error) return { error }
    const key = row.size.toUpperCase()
    if (used.has(key)) return { error: `Size ${row.size} is added twice.` }
    used.add(key)
    rows.push(row)
  }

  if (SIZE_IMAGES.some((name) => input[name] && !isImage(input[name]))) {
    return { error: 'Pictures must be uploaded files or https:// links.' }
  }

  return {
    guide: {
      ...readPage(input),
      rows,
      note_title: text(input.note_title, MAX_NOTE_TITLE),
      note: text(input.note, MAX_NOTE),
    },
  }
}

// What is saved in the dashboard. There are no built-in numbers: nothing saved
// means an empty table.
export function readSizeGuide(settings) {
  const saved = settings?.announcements?.size_guide
  const rows = Array.isArray(saved?.rows)
    ? saved.rows
        .slice(0, MAX_SIZE_ROWS)
        .map((item) => cleanRow(item).row)
        .filter(Boolean)
    : []

  return {
    ...readPage(saved),
    rows,
    note_title: text(saved?.note_title, MAX_NOTE_TITLE),
    note: text(saved?.note, MAX_NOTE),
  }
}
