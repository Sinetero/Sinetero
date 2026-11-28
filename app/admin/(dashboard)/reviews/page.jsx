import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { readHomeSections } from '@/lib/homeSections'
import ReviewList from './_components/ReviewList'

export const metadata = {
  title: 'Product Reviews | SINETERO Admin',
}

export default async function AdminReviewsPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const [reviews, settings] = await Promise.all([
    admin.adminClient
      .from('reviews')
      .select(
        `
        id, product_id, rating, review_text, is_approved, created_at,
        products ( name, slug, featured_image_url ),
        profiles:user_id ( full_name, email )
      `
      )
      .order('created_at', { ascending: false }),
    admin.adminClient
      .from('settings')
      .select('announcements')
      .eq('id', 'site_settings')
      .maybeSingle(),
  ])
  if (reviews.error) console.error('AdminReviewsPage reviews error:', reviews.error)
  if (settings.error) console.error('AdminReviewsPage settings error:', settings.error)

  // The section name is already shown in the bar above.
  return (
    <div className="w-full animate-fade-in">
      <h1 className="sr-only">Product Reviews</h1>
      {/* A read error must not look like an empty list. */}
      {reviews.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-cream-line bg-panel p-5 text-sm font-semibold text-red-600"
        >
          Could not load the reviews. Please refresh the page.
        </p>
      ) : (
        <ReviewList
          initialReviews={reviews.data || []}
          shownOnHome={!settings.error && readHomeSections(settings.data).reviews.visible}
        />
      )}
    </div>
  )
}
