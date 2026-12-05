import Header from '@/components/Header'
import Footer from '@/components/Footer'
import WaveBanner from '@/components/WaveBanner'
import { createClient } from '@/lib/supabase/server'
import FaqAccordionList from './_components/FaqAccordionList'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'FAQ | SINETERO',
  description:
    'Frequently asked questions about SINETERO streetwear products, sizing, shipping, orders and more.',
  alternates: { canonical: '/faq' },
}

// Questions are managed in the dashboard (Global FAQs).
async function getFaqs() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('global_faqs')
      .select('*')
      .order('display_order', { ascending: true })

    if (error) {
      console.error('Error fetching global FAQs:', error)
      return []
    }

    return data || []
  } catch (err) {
    if (err?.digest) throw err
    console.error('Exception fetching global FAQs:', err)
    return []
  }
}

export default async function FAQPage() {
  const faqs = await getFaqs()

  return (
    <div className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />

      <main className="pb-16">
        <WaveBanner
          eyebrow="Frequently Asked Questions"
          title={
            <>
              FA<span className="text-gold-bright">Q</span>
            </>
          }
          text="Find answers to common questions about our products, orders, shipping and more."
          spark
        />
        <FaqAccordionList faqs={faqs} />
      </main>

      <Footer />
    </div>
  )
}
