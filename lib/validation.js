const EMAIL_PATTERN = /^[^\s@%,()<>"]+@[^\s@%,()<>"]+\.[^\s@%,()<>"]{2,}$/

export function isValidEmail(value) {
  return typeof value === 'string' && value.length <= 254 && EMAIL_PATTERN.test(value)
}

// Only same-site relative paths: blocks "//evil.com" and "/\evil.com" redirects.
export function safeRedirectPath(value, fallback = '/') {
  if (typeof value !== 'string' || !value.startsWith('/')) return fallback
  if (value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) return fallback
  return value
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
