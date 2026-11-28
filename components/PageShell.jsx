import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHeroBanner from '@/components/PageHeroBanner'

export default function PageShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />
      <PageHeroBanner title={title} subtitle={subtitle} />
      <main>{children}</main>
      <Footer />
    </div>
  )
}
