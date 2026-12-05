// The public address search engines should know. A localhost or empty setting
// never reaches canonical links, the sitemap or robots.txt.
const configured = process.env.NEXT_PUBLIC_SITE_URL || ''

export const SITE_URL = (
  configured.startsWith('https://') ? configured : 'https://www.sinetero.com'
).replace(/\/+$/, '')

export const absoluteUrl = (path) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path}`)
