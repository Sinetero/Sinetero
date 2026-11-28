import { createClient } from '@/lib/supabase/server'

// The signed-in customer's id, or null for guests.
export async function getCurrentUserId() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user?.id || null
}
