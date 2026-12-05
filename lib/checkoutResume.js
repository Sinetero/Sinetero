// Keeps what a guest typed at checkout while they go to log in. Browser only.
// sessionStorage: this tab only, and nothing goes into the page address.
const KEY = 'sinetero-checkout-resume'
const MAX_AGE_MS = 30 * 60 * 1000

export function saveCheckoutResume(profile) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ profile, at: Date.now() }))
  } catch {
    // Storage blocked: the customer types the details again after logging in.
  }
}

export function readCheckoutResume() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY))
    if (!saved?.profile || Date.now() - saved.at > MAX_AGE_MS) return null
    return saved.profile
  } catch {
    return null
  }
}

export function clearCheckoutResume() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {}
}
