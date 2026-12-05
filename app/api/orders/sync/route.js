import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { isDemoMode } from '@/lib/supabase/config'
import { syncOpenShipments } from '@/lib/shiprocketOrder'

// Auto-sync for the order lists. A route (not a server action) so a slow
// Shiprocket doesn't hold up the page's other actions.
//   { scope: 'all' }  every open shipment, admins only
//   anything else     only the signed-in customer's own orders
export async function POST(request) {
  try {
    if (isDemoMode) return NextResponse.json({ success: true, changed: 0 })

    const body = await request.json().catch(() => null)

    if (body?.scope === 'all') {
      const admin = await requireAdmin()
      if (admin.ok === false) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
      }
      const { changed } = await syncOpenShipments(admin.adminClient)
      return NextResponse.json({ success: true, changed })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { changed } = await syncOpenShipments(createAdminClient(), { userId: user.id })
    return NextResponse.json({ success: true, changed })
  } catch (error) {
    console.error('Order auto-sync error:', error)
    return NextResponse.json({ success: false, error: 'Could not sync orders' }, { status: 500 })
  }
}
