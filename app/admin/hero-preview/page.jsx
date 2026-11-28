import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import HeroPreview from './HeroPreview'

export const metadata = {
  title: 'Banner Preview | SINETERO Admin',
  robots: { index: false, follow: false },
}

// Shown inside the preview box of the banner editor, without the dashboard menu.
export default async function HeroPreviewPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  return <HeroPreview />
}
