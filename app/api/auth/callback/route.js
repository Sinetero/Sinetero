import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { safeRedirectPath } from '@/lib/validation'

// OAuth (e.g. Google) return URL.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const nextPath = safeRedirectPath(searchParams.get('next'))
  const fail = (message) =>
    NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(message)}`)

  if (!code) return fail('Login was cancelled or expired.')

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    const user = data?.session?.user
    if (error || !user?.email) return fail('Login failed. Please try again.')

    const admin = createAdminClient()
    const { data: existing, error: loadError } = await admin
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()
    if (loadError) throw loadError

    if (!existing) {
      const email = user.email.toLowerCase()
      const fullName =
        user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0]
      const { error: createError } = await admin.from('profiles').insert({
        id: user.id,
        email,
        full_name: String(fullName).slice(0, 80),
        role: 'customer',
        is_active: true,
      })
      if (createError) throw createError
    }

    return NextResponse.redirect(`${origin}${nextPath}`)
  } catch (error) {
    console.error('OAuth callback error:', error)
    return fail('Unable to sign you in. Please try again.')
  }
}
