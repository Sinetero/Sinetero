// Words in {braces} that the website replaces with the shop's current figures,
// so typed text never goes out of date. Shared by the website and the dashboard.
export const LIVE_TOKENS = [
  ['free_shipping', 'Free shipping amount'],
  ['shipping_charge', 'Delivery charge'],
  ['cod_charge', 'COD charge'],
  ['online_discount', 'Online discount'],
  ['products', 'Number of products'],
  ['categories', 'Categories in stock'],
  ['sizes', 'Size range'],
  ['payment', 'Payment options'],
]

// A word with no value is left as it is.
export const fillLiveText = (text, values = {}) =>
  String(text ?? '').replace(/\{([a-z_]+)\}/g, (match, name) => values[name] ?? match)

// True while a known word could not be replaced; such text is not shown.
export const hasMissingValue = (text) =>
  LIVE_TOKENS.some(([name]) => String(text).includes(`{${name}}`))
