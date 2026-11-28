import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readHomeSections } from '@/lib/homeSections'
import HomeSectionsForm from './_components/HomeSectionsForm'

export const metadata = {
  title: 'Homepage Sections | SINETERO Admin',
}

export default async function HomeSectionsPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: settings, error } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('HomeSectionsPage settings error:', error)

  // The section name is shown in the tabs above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Homepage Sections</h1>
      {/* The form is held back on a read error so saved text is not replaced. */}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the saved content. Please refresh the page.
        </p>
      ) : (
        <HomeSectionsForm initialPage={readHomeSections(settings)} />
      )}
    </div>
  )
}
