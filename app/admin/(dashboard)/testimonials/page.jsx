import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readTestimonials } from '@/lib/testimonials'
import TestimonialsForm from './_components/TestimonialsForm'

export const metadata = {
  title: 'Testimonials | SINETERO Admin',
}

export default async function TestimonialsAdminPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: settings, error } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('TestimonialsAdminPage settings error:', error)

  return (
    <div className="w-full space-y-4">
      {/* The section name is shown in the tabs above. */}
      <h1 className="sr-only">Testimonials</h1>
      {/* The form is held back on a read error so saved entries are not replaced by a blank list. */}
      {error ? (
        <p role="alert" className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600">
          Could not load the saved testimonials. Please refresh the page.
        </p>
      ) : (
        <TestimonialsForm initial={readTestimonials(settings)} />
      )}
    </div>
  )
}
