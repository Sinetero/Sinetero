// "Remember me": when a customer turns it off, the sign-in cookies are written
// without an expiry date, so the browser drops them when it is closed.
export const SESSION_ONLY_COOKIE = 'sn_session_only'

// Applied wherever Supabase writes its cookies (server, proxy and browser).
export function authCookieOptions(options, sessionOnly) {
  // maxAge 0 means "delete this cookie" and has to stay as it is.
  if (!sessionOnly || !options || options.maxAge === 0) return options
  const { maxAge, expires, ...rest } = options
  return rest
}

// Browser only. Call before signing in. The choice itself lasts one browser session.
export function saveRememberChoice(remember) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  const life = remember ? '=; Max-Age=0' : '=1'
  document.cookie = `${SESSION_ONLY_COOKIE}${life}; Path=/; SameSite=Lax${secure}`
}
