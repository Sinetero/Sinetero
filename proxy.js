import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import { SUPABASE_ANON_KEY, SUPABASE_URL, isDemoMode } from '@/lib/supabase/config'
import { SESSION_ONLY_COOKIE, authCookieOptions } from '@/lib/rememberMe'

// Only keeps the Supabase session cookie fresh. Authorization is enforced in
// server layouts, actions and API routes (lib/adminAuth.js).
export async function proxy(request) {
  let response = NextResponse.next({ request })
  if (isDemoMode) return response
  // Nothing to refresh for signed-out visitors.
  if (!request.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return response

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        const sessionOnly = request.cookies.get(SESSION_ONLY_COOKIE)?.value === '1'
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, authCookieOptions(options, sessionOnly))
        )
      },
    },
  })

  try {
    await supabase.auth.getUser()
  } catch (error) {
    console.error('Session refresh failed:', error)
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|images/|api/webhooks|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)'],
}
