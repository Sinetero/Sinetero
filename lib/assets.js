// Site photos come from ImageKit when it is configured, otherwise from /public/images.
// Upload them to your ImageKit account with:  npm run upload-images
const endpoint = (process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || '').replace(/\/+$/, '')

export const siteImage = (path) =>
  endpoint ? `${endpoint}/sinetero/${path}` : `/images/${path}`

// Picture for the shop's "All Products" filter until the admin uploads another one.
export const DEFAULT_ALL_PRODUCTS_IMAGE = siteImage('home/all-products.webp')
