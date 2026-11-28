import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, isDemoMode } from './config'
import { createDemoClient } from '@/lib/demo/client'

/**
 * Service-role client. Bypasses RLS, so only call it from server code and always
 * check who the caller is before mutating anything.
 */
export function createAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createAdminClient() must never run in the browser.')
  }
  if (isDemoMode) return createDemoClient()

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) {
    throw new Error('Set SUPABASE_SERVICE_ROLE_KEY in your server environment.')
  }

  return createClient(SUPABASE_URL, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
