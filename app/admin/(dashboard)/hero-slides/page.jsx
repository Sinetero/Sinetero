import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readHeroBanners } from '@/lib/heroBanners'
import { readHomeSections } from '@/lib/homeSections'
import BannerManager from './_components/BannerManager'

export const metadata = {
  title: 'Hero Section | SINETERO Admin',
}

export default async function AdminHeroSlidesPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const db = admin.adminClient
  const [settings, oldText, oldSlides] = await Promise.all([
    db.from('settings').select('announcements').eq('id', 'site_settings').maybeSingle(),
    db.from('hero_section').select('*').eq('id', 'main').maybeSingle(),
    db.from('hero_slides').select('*').eq('is_active', true).order('display_order'),
  ])
  if (settings.error) console.error('AdminHeroSlidesPage settings error:', settings.error)

  // The editor is held back on a read error so saved banners are not replaced.
  if (settings.error) {
    return (
      <p
        role="alert"
        className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
      >
        Could not load the saved banners. Please refresh the page.
      </p>
    )
  }

  // Words and photos set up before each banner had its own.
  const text = Object.fromEntries(
    Object.entries(oldText.data || {}).filter(([, value]) => typeof value === 'string' && value)
  )
  const slides = (oldSlides.data || []).filter((s) => !s.position || s.position === 'right')
  const page = readHomeSections(settings.data)

  return (
    <div className="w-full animate-fade-in space-y-4">
      <h1 className="sr-only">Hero Section</h1>
      <BannerManager
        initialBanners={readHeroBanners(settings.data, { text, slides })}
        initialPoints={page.hero_extras.points}
      />
    </div>
  )
}
