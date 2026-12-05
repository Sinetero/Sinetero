import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'

import ProductForm from '../_components/ProductForm'

export const metadata = {
  title: 'New Product',
}

export default async function NewProductPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: categories, error } = await admin.adminClient
    .from('categories')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) console.error('NewProductPage categories error:', error)

  return (
    <div className="w-full animate-fade-in">
      <ProductForm categories={categories || []} />
    </div>
  )
}
