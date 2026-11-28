import { notFound, redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import CategoryForm from '../../_components/CategoryForm'

export const metadata = {
  title: 'Edit Category | SINETERO Admin',
}

export default async function EditCategoryPage({ params }) {
  const { id } = await params
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const { data: category } = await admin.adminClient
    .from('categories')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (!category) notFound()

  return (
    <div className="w-full animate-fade-in">
      <CategoryForm category={category} />
    </div>
  )
}
