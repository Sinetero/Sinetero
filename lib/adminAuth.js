import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { isDemoMode } from '@/lib/supabase/config'

// The single gate for every admin page, server action and API route.
// Admin = a verified Supabase session AND profiles.role = 'admin' AND active.
export async function requireAdmin() {
  const denied = { ok: false, error: 'Unauthorized' }

  try {
    // Reading the session first also marks the route as dynamic.
    const supabase = await createClient()

    if (isDemoMode) {
      if (process.env.NODE_ENV === 'production') return denied
      return { ok: true, userId: 'demo-admin', adminClient: createAdminClient() }
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) return denied

    const adminClient = createAdminClient()
    const { data: profile, error } = await adminClient
      .from('profiles')
      .select('role, is_active')
      .eq('id', user.id)
      .maybeSingle()

    if (error || !profile || profile.role !== 'admin' || profile.is_active === false) {
      return denied
    }

    return { ok: true, userId: user.id, adminClient }
  } catch (e) {
    // Next.js uses thrown errors to detect dynamic rendering; let those through.
    if (e?.digest) throw e
    console.error('requireAdmin error:', e)
    return denied
  }
}
