// Who a product is made for. Saved in products.audience.
export const AUDIENCES = [
  ['men', 'Men'],
  ['women', 'Women'],
  ['kids', 'Kids'],
  ['unisex', 'Unisex (Men and Women)'],
]

// The sections customers can browse. Unisex products show in Men and Women.
export const SECTIONS = ['men', 'women', 'kids']

export const ADULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL']
// Kids sizes go by age in years.
export const KIDS_SIZES = ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y']

export const sizesFor = (audience) => (audience === 'kids' ? KIDS_SIZES : ADULT_SIZES)

export const isAudience = (value) => AUDIENCES.some(([key]) => key === value)

// The section named in a shop link, or '' for the whole shop.
export const readSection = (value) => (SECTIONS.includes(value) ? value : '')

export const sectionName = (section) => AUDIENCES.find(([key]) => key === section)?.[1] || ''

export function inSection(audience, section) {
  if (!section) return true
  const value = audience || 'unisex'
  return value === section || (value === 'unisex' && section !== 'kids')
}
