import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getAllSizeCharts } from '@/actions/size-charts'

import SizeChartManager from './_components/SizeChartManager'

export const metadata = {
  title: 'Size Chart',
}

export default async function SizeChartPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const result = await getAllSizeCharts()
  if (!result.success) console.error('SizeChartPage load error:', result.error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Size Chart</h1>
      {/* A read error must not look like an empty library. */}
      {result.success ? (
        <SizeChartManager initialCharts={result.data} />
      ) : (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the size charts. Please refresh the page.
        </p>
      )}
    </div>
  )
}
