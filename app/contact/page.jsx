import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Contact from '@/components/Contact'

export const metadata = {
  title: 'Contact Us | SINETERO',
  description: 'Questions about an order, sizing or anything else? Contact SINETERO.',
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />
      <main>
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
