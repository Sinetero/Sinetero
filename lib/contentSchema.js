// Shared by the pages edited in the dashboard: each page describes its sections
// and fields once, and that description drives the form and the checks.

export const text = (key, label, max = 60, hint) => ({ key, label, type: 'text', max, hint })
export const area = (key, label, max = 400, hint) => ({
  key,
  label,
  type: 'textarea',
  max,
  hint,
})
export const image = (key, label, hint) => ({ key, label, type: 'image', hint })
export const link = (key, label) => ({
  key,
  label,
  type: 'link',
  hint: 'A page on this website, for example /shop',
})
export const toggle = (key, label) => ({ key, label, type: 'toggle' })
// `fixed` lists always have the same number of entries.
export const fixed = (key, label, itemName, fields) => ({
  key,
  label,
  type: 'list',
  itemName,
  fields,
  fixed: true,
})
export const list = (key, label, itemName, max, fields, hint) => ({
  key,
  label,
  type: 'list',
  itemName,
  max,
  fields,
  hint,
})

export const isImage = (url) =>
  typeof url === 'string' &&
  url.length <= 500 &&
  (url.startsWith('https://') || url.startsWith('/images/'))

// Buttons stay on this website.
export const isLink = (url) =>
  typeof url === 'string' && url.length <= 200 && /^(\/(?![/\\])|#)[^\\\s]*$/.test(url)

// Takes each value from `saved` when it is usable, otherwise from `fallback`.
function readFields(fields, saved, fallback) {
  const result = {}
  for (const field of fields) {
    const value = saved?.[field.key]
    const original = fallback?.[field.key]

    if (field.type === 'image') {
      result[field.key] = isImage(value) ? value : original || ''
    } else if (field.type === 'link') {
      result[field.key] = isLink(value) ? value : original || '/shop'
    } else if (field.type === 'toggle') {
      result[field.key] = typeof value === 'boolean' ? value : Boolean(original)
    } else if (field.type === 'list') {
      if (field.fixed) {
        result[field.key] = original.map((item, i) => readFields(field.fields, value?.[i], item))
      } else {
        const entries = Array.isArray(value) ? value.slice(0, field.max) : original || []
        result[field.key] = entries.map((item) => readFields(field.fields, item, {}))
      }
    } else {
      // An empty box is kept, so a piece of text can be left out.
      result[field.key] =
        typeof value === 'string' ? value.trim().slice(0, field.max) : original || ''
    }
  }
  return result
}

// What is saved in the dashboard laid over the defaults.
export function readSections(schema, saved, defaults) {
  return Object.fromEntries(
    schema.map(({ key, fields, alwaysShown }) => [
      key,
      {
        ...readFields(fields, saved?.[key], defaults[key]),
        visible: alwaysShown || saved?.[key]?.visible !== false,
      },
    ])
  )
}

// Finds the first image or link the admin typed that cannot be used.
function findProblem(fields, input, where) {
  for (const field of fields) {
    const value = input?.[field.key]
    if (field.type === 'image' && value && !isImage(value)) {
      return `${where}: ${field.label} must be an uploaded file or an https:// link.`
    }
    if (field.type === 'link' && value && !isLink(value)) {
      return `${where}: ${field.label} must be a page on this website, such as /shop.`
    }
    if (field.type === 'list') {
      if (value && (!Array.isArray(value) || value.length > (field.max || value.length))) {
        return `${where}: ${field.label} has too many entries.`
      }
      for (const item of value || []) {
        const problem = findProblem(field.fields, item, where)
        if (problem) return problem
      }
    }
  }
  return null
}

// Checks everything the admin sends before it is saved.
export function cleanSections(schema, input, defaults) {
  if (!input || typeof input !== 'object') return { error: 'Nothing to save.' }
  for (const { key, title, fields } of schema) {
    const error = findProblem(fields, input[key], title)
    if (error) return { error }
  }
  return { page: readSections(schema, input, defaults) }
}
