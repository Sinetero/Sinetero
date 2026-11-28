import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { SUPABASE_ANON_KEY, SUPABASE_URL, isDemoMode } from './config'
import { createDemoClient } from '@/lib/demo/client'
import { SESSION_ONLY_COOKIE, authCookieOptions } from '@/lib/rememberMe'

// Request-scoped client that acts as the signed-in visitor (RLS applies).
export async function createClient() {
  const cookieStore = await cookies()
  if (isDemoMode) return createDemoClient()

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          const sessionOnly = cookieStore.get(SESSION_ONLY_COOKIE)?.value === '1'
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, authCookieOptions(options, sessionOnly))
          )
        } catch {
          // Server Components cannot write cookies; proxy.js refreshes them instead.
        }
      },
    },
  })
}
