import { getShippingSettings } from '@/actions/admin/shipping'
import { getCoupons } from '@/actions/admin/coupons'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import CheckoutForm from './_components/CheckoutForm'
import { createClient } from '@/lib/supabase/server'
import { isRazorpayEnabled } from '@/lib/razorpay'
import { Check, ShieldCheck } from 'lucide-react'

export const metadata = {
  title: 'Secure Checkout | SINETERO',
}

export default async function CheckoutPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const shipping = await getShippingSettings()
  const coupons = await getCoupons()
  const hasCoupons = coupons.some((c) => c.is_active)

  return (
    <>
      <Header />
      <main className="min-h-screen bg-cream pb-20 pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
        <section className="border-t border-white/10 bg-ink text-white [main:has([data-order-success])_&]:hidden">
          <div className="mx-auto flex max-w-wrap flex-col gap-5 px-5 py-6 lg:flex-row lg:items-center lg:justify-between md:px-10 lg:px-16 xl:px-28">
            <div className="flex items-center gap-4 sm:gap-6">
              <ShieldCheck
                className="h-14 w-14 shrink-0 text-gold-bright sm:h-20 sm:w-20"
                strokeWidth={1.4}
              />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-white/80 sm:text-xs">
                  Almost yours
                </p>
                <h1 className="mt-1 font-display text-3xl font-extrabold md:text-4xl">
                  Secure <span className="text-gold-bright">Checkout</span>
                </h1>
                <p className="mt-1 text-sm text-white/75 sm:text-base">
                  Complete your order with a safe and seamless checkout.
                </p>
              </div>
            </div>
            <ol className="flex items-center gap-2 text-xs font-bold sm:gap-3 sm:text-sm">
              {['Cart', 'Details & Payment', 'Confirmation'].map((step, i) => (
                <li key={step} className="flex items-center gap-2 sm:gap-3">
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      className={`h-0.5 w-5 rounded-full sm:w-12 ${
                        i === 1 ? 'bg-gold-bright' : 'bg-white/25'
                      }`}
                    />
                  )}
                  <span
                    aria-current={i === 1 ? 'step' : undefined}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${
                      i === 0
                        ? 'bg-white text-ink'
                        : i === 1
                          ? 'bg-gold text-ink'
                          : 'bg-white/15 text-white/80'
                    }`}
                  >
                    {i === 0 ? <Check className="h-5 w-5" strokeWidth={3.5} /> : i + 1}
                  </span>
                  <span className={i === 1 ? 'text-white' : 'hidden text-white/70 sm:inline'}>
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="mx-auto max-w-wrap px-4 pt-6 md:px-10 md:pt-8 lg:px-16 xl:px-28">
          <CheckoutForm
            shipping={shipping}
            isLoggedIn={!!user}
            hasCoupons={hasCoupons}
            razorpayEnabled={isRazorpayEnabled()}
          />
        </div>
      </main>
      <Footer />
    </>
  )
}
