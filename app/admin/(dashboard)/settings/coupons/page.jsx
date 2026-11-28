import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getAnnouncementsConfig } from '@/actions/admin/announcements'
import CouponsList from './_components/CouponsList'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Coupons | SINETERO Admin',
}

export default async function AdminCouponsPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const [coupons, announcements] = await Promise.all([
    admin.adminClient.from('coupons').select('*').order('created_at', { ascending: false }),
    getAnnouncementsConfig(),
  ])
  if (coupons.error) console.error('AdminCouponsPage error:', coupons.error)

  // The code the bar at the top of the website is advertising, if any.
  const spotlight = announcements?.coupon_item
  const advertised =
    announcements?.is_enabled && spotlight && spotlight.is_enabled !== false
      ? String(spotlight.coupon_code || '')
          .trim()
          .toUpperCase()
      : ''

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Coupons</h1>
      {/* A read error must not look like an empty list. */}
      {coupons.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the coupons. Please refresh the page.
        </p>
      ) : (
        <CouponsList initialCoupons={coupons.data || []} advertised={advertised} />
      )}
    </div>
  )
}
