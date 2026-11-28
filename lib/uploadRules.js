const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_VIDEO_BYTES = 60 * 1024 * 1024

export const UPLOAD_ROOT = '/sinetero'

// SVG is deliberately not allowed: it can carry scripts.
export function validateUpload(file, { imagesOnly = false } = {}) {
  if (!file || typeof file === 'string' || !file.size) return 'No file provided'

  if (IMAGE_TYPES.includes(file.type)) {
    return file.size > MAX_IMAGE_BYTES ? 'Images must be 10 MB or smaller.' : null
  }
  if (!imagesOnly && VIDEO_TYPES.includes(file.type)) {
    return file.size > MAX_VIDEO_BYTES ? 'Videos must be 60 MB or smaller.' : null
  }
  return 'This file type is not allowed.'
}

// Everything is kept under UPLOAD_ROOT, whatever the browser asks for.
export function safeUploadFolder(requested) {
  const parts = String(requested || '')
    .split('/')
    .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter(Boolean)
    .slice(0, 3)
  if (parts[0] === UPLOAD_ROOT.slice(1)) parts.shift()
  return [UPLOAD_ROOT, ...parts].join('/')
}

export function safeFileName(name) {
  const cleaned = String(name || '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(-80)
  return cleaned || `upload_${Date.now()}`
}
