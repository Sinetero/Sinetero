import { redirect } from 'next/navigation'
import { getAdminProfile } from '@/actions/admin/profile'
import ProfileForm from './_components/ProfileForm'

export const metadata = {
  title: 'Manage Profile | Admin Dashboard',
}

export default async function ManageProfilePage() {
  const profile = await getAdminProfile()
  if (!profile) redirect('/admin/login')

  // The section name is already shown in the bar above.
  return (
    <div className="max-w-xl animate-fade-in">
      <h1 className="sr-only">Manage Profile</h1>
      <ProfileForm initialProfile={profile} />
    </div>
  )
}
