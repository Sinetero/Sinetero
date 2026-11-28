import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/adminAuth'
import { getShippingSettings } from '@/actions/admin/shipping'
import ShippingForm from './_components/ShippingForm'

export const metadata = {
  title: 'Shipping Settings | Admin Dashboard',
}

export default async function ShippingSettingsPage() {
  const admin = await requireAdmin()
  if (admin.ok === false) redirect('/admin/login')

  const shipping = await getShippingSettings()

  // The section name is already shown in the bar above.
  return (
    <div className="max-w-2xl animate-fade-in">
      <h1 className="sr-only">Shipping Settings</h1>
      <ShippingForm initialShipping={shipping} />
    </div>
  )
}
