import { siteImage } from './assets'

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')

// Emails and the payment window load the logo from outside the site, so they need a
// full URL. PNG is forced because some email apps can't show WebP.
export function absoluteLogoUrl(file = 'logo-light.png') {
  const url = siteImage(`brand/${file}`)
  return url.startsWith('http') ? `${url}?tr=f-png,h-200` : `${siteUrl}${url}`
}

export const emailLogo = (height = 96) =>
  `<img src="${absoluteLogoUrl()}" alt="SINETERO" height="${height}" style="display: inline-block; height: ${height}px; width: auto; border: 0;" />`
