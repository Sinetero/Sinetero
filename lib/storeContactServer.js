// Server only: reads the saved contact details once per request.
import { cache } from 'react'
import { createAdminClient } from '@/lib/supabase/admin'
import { readContact } from './storeContact'

export const getStoreContact = cache(async () => {
  try {
    const { data, error } = await createAdminClient()
      .from('settings')
      .select('announcements')
      .eq('id', 'site_settings')
      .maybeSingle()
    if (error) console.error('getStoreContact error:', error)
    return readContact(data)
  } catch (error) {
    // Next.js uses thrown errors to detect dynamic rendering; let those through.
    if (error?.digest) throw error
    console.error('getStoreContact error:', error)
    return readContact(null)
  }
})
