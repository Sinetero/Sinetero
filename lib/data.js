// Brand details. The contact values are only the starting ones: the Store
// Contact page in the dashboard replaces them (see lib/storeContact.js).
export const SITE = {
  name: 'SINETERO',
  tagline: 'Premium streetwear for everyday comfort and style.',
  email: 'info@sinetero.com',
  phone: '', // e.g. '+91 98765 43210'
  phoneHref: '', // e.g. '+919876543210'
  whatsapp: '', // digits only, with country code
  whatsappMessage: "Hi SINETERO! I'd like to know more about your collection.",
  address: '',
  instagram: 'sinetero', // handle without @
  facebook: '', // page name
}

export const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop', menu: 'categories' },
  { label: 'Men', href: '/shop?for=men', section: 'men' },
  { label: 'Women', href: '/shop?for=women', section: 'women' },
  { label: 'Kids', href: '/shop?for=kids', section: 'kids' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
]
