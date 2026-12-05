import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import CustomerAccountView from './_components/CustomerAccountView'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const metadata = {
  title: 'Customer Account | SINETERO',
  description:
    'Manage your SINETERO orders, live tracking, shipping addresses, and account settings.',
}

export default async function CustomerProfilePage({ searchParams }) {
  const { tab } = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const currentUserId = user?.id
  const currentUserEmail = user?.email
  const currentUserName = user?.user_metadata?.full_name || null

  // Secure Auth Guard: If not logged in, redirect to login page immediately
  if (!currentUserId) {
    const back = /^[a-z]+$/.test(tab || '') ? `/profile?tab=${tab}` : '/profile'
    redirect(`/login?redirect=${encodeURIComponent(back)}`)
  }

  let initialProfile = null
  let initialAddresses = []
  let initialOrders = []

  const adminSupabase = createAdminClient()

  // 1. Fetch user profile
  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('*')
    .eq('id', currentUserId)
    .maybeSingle()

  if (profile) {
    initialProfile = {
      id: profile.id,
      full_name: profile.full_name || currentUserName || '',
      email: profile.email || currentUserEmail || '',
      phone: profile.phone || '',
      avatar_url: profile.avatar_url || user?.user_metadata?.avatar_url || 'theme-pink',
    }
  } else {
    initialProfile = {
      id: currentUserId,
      full_name: currentUserName || '',
      email: currentUserEmail || '',
      phone: '',
      avatar_url: user?.user_metadata?.avatar_url || 'theme-pink',
    }
  }

  // 2. Fetch all user addresses
  const { data: addresses } = await adminSupabase
    .from('addresses')
    .select('*')
    .eq('user_id', currentUserId)
    .eq('is_archived', false)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  if (addresses && addresses.length > 0) {
    initialAddresses = addresses
  }

  // 3. Fetch user orders with items
  const { data: userOrders } = await adminSupabase
    .from('orders')
    .select(
      `
      *,
      order_items (
        id,
        product_id,
        variant_id,
        product_name,
        variant_name,
        price_at_purchase,
        quantity,
        line_total
      )
    `
    )
    .eq('user_id', currentUserId)
    .order('created_at', { ascending: false })

  if (userOrders && userOrders.length > 0) {
    // Collect product ids to attach images
    const productIds = Array.from(
      new Set(
        userOrders
          .flatMap((o) => o.order_items || [])
          .map((item) => item.product_id)
          .filter(Boolean)
      )
    )

    let productImagesMap = {}
    if (productIds.length > 0) {
      const { data: products } = await adminSupabase
        .from('products')
        .select('id, featured_image_url')
        .in('id', productIds)

      if (products) {
        products.forEach((p) => {
          if (p.featured_image_url) {
            productImagesMap[p.id] = p.featured_image_url
          }
        })
      }
    }

    initialOrders = userOrders.map((order) => ({
      ...order,
      order_items: (order.order_items || []).map((item) => ({
        ...item,
        image_url: (item.product_id && productImagesMap[item.product_id]) || '',
      })),
    }))
  }

  return (
    <>
      <Header />
      <div className="bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
        <CustomerAccountView
          initialUser={{
            id: currentUserId,
            email: currentUserEmail,
            full_name: currentUserName,
            // set only after the customer typed an emailed code
            emailVerified: Boolean(user.app_metadata?.email_code_verified),
            avatar_url: initialProfile?.avatar_url || null,
          }}
          initialProfile={initialProfile}
          initialAddresses={initialAddresses}
          initialOrders={initialOrders}
          isLoggedIn={true}
        />
      </div>
      <Footer />
    </>
  )
}
