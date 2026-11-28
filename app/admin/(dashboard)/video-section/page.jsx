import {
  getAdminShoppableVideos,
  getProductOptions,
  getVideoSectionSettings,
} from '@/actions/admin/shoppableVideos'
import { VideoSectionManager } from './_components/VideoSectionManager'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'

export const metadata = {
  title: 'Video Section | Admin Dashboard',
}

export const dynamic = 'force-dynamic'

export default async function AdminVideoSectionPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const [{ videos, error }, products, settings] = await Promise.all([
    getAdminShoppableVideos(),
    getProductOptions(),
    getVideoSectionSettings(),
  ])

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in space-y-4">
      <h1 className="sr-only">Video Section</h1>
      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700"
        >
          {error}
        </p>
      )}
      <VideoSectionManager initialVideos={videos} products={products} initialSettings={settings} />
    </div>
  )
}
