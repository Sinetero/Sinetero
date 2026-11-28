import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import CategoryForm from '../_components/CategoryForm'

export const metadata = {
  title: 'New Category | SINETERO Admin',
}

export default async function NewCategoryPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  return (
    <div className="w-full animate-fade-in">
      <CategoryForm />
    </div>
  )
}
