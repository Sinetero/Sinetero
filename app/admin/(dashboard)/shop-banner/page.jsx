import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readShopBanner } from '@/lib/shopBanner'
import ShopBannerForm from './_components/ShopBannerForm'

export const metadata = {
  title: 'Shop Banner | SINETERO Admin',
}

export default async function ShopBannerPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: settings, error } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('ShopBannerPage settings error:', error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Shop Banner</h1>
      {/* The form is held back on a read error so saved photos are not replaced. */}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the saved photos. Please refresh the page.
        </p>
      ) : (
        <ShopBannerForm initialPhotos={readShopBanner(settings)} />
      )}
    </div>
  )
}
