import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'
import { SUPABASE_ANON_KEY, SUPABASE_URL, isDemoMode } from './config'
import { createDemoClient } from '@/lib/demo/client'
import { SESSION_ONLY_COOKIE, authCookieOptions } from '@/lib/rememberMe'

// Our own cookie handling, so a refreshed session still respects "Remember me".
const browserCookies = {
  getAll() {
    return typeof document === 'undefined' ? [] : parseCookieHeader(document.cookie)
  },
  setAll(cookiesToSet) {
    if (typeof document === 'undefined') return
    const sessionOnly = parseCookieHeader(document.cookie).some(
      (c) => c.name === SESSION_ONLY_COOKIE && c.value === '1'
    )
    cookiesToSet.forEach(({ name, value, options }) => {
      document.cookie = serializeCookieHeader(name, value, authCookieOptions(options, sessionOnly))
    })
  },
}

export function createClient() {
  if (isDemoMode) return createDemoClient()
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, { cookies: browserCookies })
}
