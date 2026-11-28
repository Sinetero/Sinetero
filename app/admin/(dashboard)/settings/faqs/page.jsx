import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getGlobalFaqs } from '@/actions/global_faqs'
import { GlobalFaqsEditor } from '@/components/admin/GlobalFaqsEditor'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Global FAQs | SINETERO Admin',
}

export default async function GlobalFaqsPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { success, data } = await getGlobalFaqs()

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Global FAQs</h1>
      {success ? (
        <GlobalFaqsEditor initialFaqs={data || []} />
      ) : (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the questions. Please refresh the page.
        </p>
      )}
    </div>
  )
}
