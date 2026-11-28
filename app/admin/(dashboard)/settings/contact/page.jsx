import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { savedContact } from '@/lib/storeContact'
import ContactForm from './_components/ContactForm'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Store Contact | SINETERO Admin',
}

export default async function StoreContactPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data, error } = await admin.adminClient
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('StoreContactPage error:', error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Store Contact</h1>
      {/* The form is held back on a read error so saved details are not replaced. */}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the contact details. Please refresh the page.
        </p>
      ) : (
        <ContactForm initialContact={savedContact(data)} />
      )}
    </div>
  )
}
