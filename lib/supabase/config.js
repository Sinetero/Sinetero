// Safe to import from both server and browser code: only public values here.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes('placeholder')
)

// Demo mode = no database connected yet. The site renders sample data and every
// write is rejected. The admin dashboard only opens in demo mode during local
// development (see lib/adminAuth.js), never in a production build.
export const isDemoMode = !isSupabaseConfigured
