import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getAnnouncementsConfig } from '@/actions/admin/announcements'
import { getCoupons } from '@/actions/admin/coupons'
import { getLiveValues } from '@/lib/liveValues'
import { AnnouncementForm } from './_components/AnnouncementForm'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Announcements | SINETERO Admin',
}

export default async function AdminAnnouncementsPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const [config, coupons, liveValues] = await Promise.all([
    getAnnouncementsConfig(),
    getCoupons(),
    getLiveValues(admin.adminClient),
  ])

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Announcements</h1>
      <AnnouncementForm
        initialConfig={config}
        availableCoupons={coupons || []}
        liveValues={liveValues}
      />
    </div>
  )
}
