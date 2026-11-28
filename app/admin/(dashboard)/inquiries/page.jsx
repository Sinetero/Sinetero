import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getInquiries } from '@/actions/admin/inquiries'
import InquiriesList from './_components/InquiriesList'

export const metadata = {
  title: 'Contact Inquiries | SINETERO Admin',
}

export default async function AdminInquiriesPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { success, inquiries } = await getInquiries()

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Contact Inquiries</h1>
      {/* A read error must not look like an empty inbox. */}
      {success ? (
        <InquiriesList initialInquiries={inquiries} />
      ) : (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the messages. Please refresh the page.
        </p>
      )}
    </div>
  )
}
