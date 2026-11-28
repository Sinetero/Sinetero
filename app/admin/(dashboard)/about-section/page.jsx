import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readAboutPage } from '@/lib/aboutSection'
import { AboutSectionForm } from './_components/AboutSectionForm'

export const metadata = {
  title: 'About Page | SINETERO Admin',
}

export default async function AdminAboutSectionPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: settings, error } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('AdminAboutSectionPage settings error:', error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">About Page</h1>
      {/* The form is held back on a read error so saved text is not replaced. */}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the saved content. Please refresh the page.
        </p>
      ) : (
        <AboutSectionForm initialPage={readAboutPage(settings)} />
      )}
    </div>
  )
}
