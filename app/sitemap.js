import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/seo'

const PAGES = [
  ['', 'daily', 1.0],
  ['/shop', 'daily', 0.9],
  ['/about', 'monthly', 0.7],
  ['/contact', 'monthly', 0.7],
  ['/faq', 'monthly', 0.6],
  ['/size-guide', 'monthly', 0.5],
  ['/policies/privacy', 'yearly', 0.3],
  ['/policies/terms', 'yearly', 0.3],
  ['/policies/shipping', 'yearly', 0.3],
]

const entry = (path, changeFrequency, priority, updatedAt) => ({
  url: `${SITE_URL}${path}`,
  ...(updatedAt ? { lastModified: new Date(updatedAt) } : {}),
  changeFrequency,
  priority,
})

export default async function sitemap() {
  const pages = PAGES.map(([path, frequency, priority]) => entry(path, frequency, priority))

  try {
    const supabase = await createClient()
    const [products, categories] = await Promise.all([
      supabase
        .from('products')
        .select('id, slug, updated_at')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('slug, updated_at').eq('is_active', true),
    ])
    if (products.error) console.error('Sitemap products error:', products.error)
    if (categories.error) console.error('Sitemap categories error:', categories.error)

    return [
      ...pages,
      ...(categories.data || []).map((c) =>
        entry(`/shop?category=${encodeURIComponent(c.slug)}`, 'weekly', 0.7, c.updated_at)
      ),
      // The slug is the real address: an id only redirects to it.
      ...(products.data || []).map((p) =>
        entry(`/shop/${encodeURIComponent(p.slug || p.id)}`, 'weekly', 0.8, p.updated_at)
      ),
    ]
  } catch (error) {
    if (error?.digest) throw error
    console.error('Sitemap error:', error)
    return pages
  }
}
