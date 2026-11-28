import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readSizeGuide } from '@/lib/sizeGuide'
import SizeGuideForm from './_components/SizeGuideForm'

export const metadata = {
  title: 'Size Guide Page | SINETERO Admin',
}

export default async function SizeGuideAdminPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: settings, error } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('SizeGuideAdminPage settings error:', error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Size Guide Page</h1>
      {/* The form is held back on a read error so saved sizes are not replaced by a blank table. */}
      {error ? (
        <p role="alert" className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600">
          Could not load the saved sizes. Please refresh the page.
        </p>
      ) : (
        <SizeGuideForm initialGuide={readSizeGuide(settings)} />
      )}
    </div>
  )
}
