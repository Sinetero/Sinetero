import Link from 'next/link'
import { XCircle } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import OrderSuccess from '@/components/OrderSuccess'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatPrice } from '@/lib/store'
import ClearCartOnSuccess from './_components/ClearCartOnSuccess'

export const metadata = {
  title: 'Order Status | SINETERO',
}

export const dynamic = 'force-dynamic'

export default async function CheckoutCompletePage({ searchParams }) {
  const { order: orderNumber } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let order = null
  if (user && orderNumber) {
    const { data } = await supabase
      .from('orders')
      .select('order_number, payment_status, total_amount, razorpay_payment_id')
      .eq('order_number', orderNumber)
      .eq('user_id', user.id)
      .maybeSingle()
    order = data
  }

  // The session cookie can lag by a request right after the browser verifies
  // a Razorpay payment and redirects here (fresh login/OTP sessions, or a
  // cookie that hasn't round-tripped yet) — don't show a just-paid order as
  // failed just because this one request couldn't read the session. Fall
  // back to a direct, just-paid lookup, scoped tightly by time so an old or
  // guessed order number can't be used to pull up someone else's order.
  if (!order && orderNumber) {
    const admin = createAdminClient()
    const { data } = await admin
      .from('orders')
      .select('order_number, payment_status, total_amount, razorpay_payment_id, paid_at')
      .eq('order_number', orderNumber)
      .eq('payment_status', 'paid')
      .maybeSingle()

    if (data?.paid_at && Date.now() - new Date(data.paid_at).getTime() < 30 * 60 * 1000) {
      order = data
    }
  }

  const isPaid = order?.payment_status === 'paid'

  return (
    <div className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />
      <main className="px-4 py-4 pb-16">
        {isPaid ? (
          <>
            <ClearCartOnSuccess />
            {/* No address here: this page can open before the login is recognised. */}
            <OrderSuccess
              title={['Payment', 'Successful!']}
              message="Thank you for shopping with SINETERO. Your order is confirmed."
              orderNumber={order.order_number}
              total={formatPrice(order.total_amount)}
              payment="Paid Online"
              paymentId={order.razorpay_payment_id}
            />
          </>
        ) : (
          <div className="mx-auto mt-4 max-w-lg overflow-hidden rounded-[32px] bg-white text-center shadow-card md:mt-8">
            <div className="bg-ink px-6 py-9 text-white">
              <XCircle className="mx-auto h-20 w-20 text-rose-400" strokeWidth={1.6} />
              <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">
                Payment <span className="text-gold-bright">Not Completed</span>
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/80">
                {order
                  ? "Your payment didn't go through. Any amount debited will be refunded automatically. Please try again."
                  : "We couldn't find this order, or you're not signed in to the account that placed it."}
              </p>
            </div>
            <div className="space-y-3 p-6">
              <Link
                prefetch={false}
                href="/checkout"
                className="flex items-center justify-center rounded-2xl bg-gold py-4 font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
              >
                Try Again
              </Link>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  prefetch={false}
                  href="/profile?tab=orders"
                  className="flex items-center justify-center rounded-2xl bg-ink py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-gold hover:text-ink"
                >
                  My Orders
                </Link>
                <Link
                  prefetch={false}
                  href="/shop"
                  className="flex items-center justify-center rounded-2xl border border-border py-3.5 text-sm font-extrabold text-ink transition-colors hover:border-ink"
                >
                  Shop Now
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
