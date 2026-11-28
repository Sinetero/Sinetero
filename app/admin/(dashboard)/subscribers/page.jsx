import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getSubscribers } from '@/actions/admin/subscribers'
import { couponStatus } from '@/lib/coupons'
import SubscribersManager from './_components/SubscribersManager'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Subscribers | SINETERO Admin',
}

export default async function SubscribersPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const [result, coupons] = await Promise.all([
    getSubscribers(),
    admin.adminClient
      .from('coupons')
      .select('code, is_active, starts_at, expires_at, usage_limit, used_count')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
  ])
  if (coupons.error) console.error('SubscribersPage coupons error:', coupons.error)

  // Codes a customer can use today. null when they could not be read.
  const couponCodes = coupons.error
    ? null
    : coupons.data.filter((c) => couponStatus(c) === 'active').map((c) => c.code)

  // Links inside an email only work with the live https address.
  const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
  const shopLink = site.startsWith('https://') ? `${site}/shop` : ''

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Subscribers</h1>
      {/* A read error must not look like an empty list. */}
      {result.success ? (
        <SubscribersManager
          initialSubscribers={result.subscribers}
          couponCodes={couponCodes}
          shopLink={shopLink}
          // Only whether a key exists is sent to the browser, never the key.
          emailReady={Boolean(process.env.BREVO_API_KEY)}
        />
      ) : (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the subscribers. Please refresh the page.
        </p>
      )}
    </div>
  )
}
