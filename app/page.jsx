import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Newsletter from '@/components/Newsletter'
import Hero from '@/components/home/Hero'
import CategoryGrid from '@/components/home/CategoryGrid'
import PromoBanner from '@/components/home/PromoBanner'
import BestSellers from '@/components/home/BestSellers'
import FeatureTiles from '@/components/home/FeatureTiles'
import StorySection from '@/components/home/StorySection'
import Testimonials from '@/components/home/Testimonials'
import CustomerStories from '@/components/home/CustomerStories'
import InstagramStrip from '@/components/home/InstagramStrip'
import ShoppableVideoSection from '@/components/ShoppableVideoSection'
import { createAdminClient } from '@/lib/supabase/admin'
import { getHomeData } from '@/lib/homeData'
import TrustStrip from '@/components/home/TrustStrip'
import { isRazorpayEnabled } from '@/lib/razorpay'
import JsonLd from '@/components/JsonLd'
import { SITE_URL, absoluteUrl } from '@/lib/seo'
import { getStoreContact } from '@/lib/storeContactServer'

export const dynamic = 'force-dynamic'
export const metadata = { alternates: { canonical: '/' } }

// Tells search engines who the shop is. Details come from Store Contact.
function siteSchema(site) {
  const profiles = [
    site.instagram && `https://www.instagram.com/${site.instagram}`,
    site.facebook && `https://www.facebook.com/${site.facebook}`,
  ].filter(Boolean)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: site.name,
        url: SITE_URL,
        logo: absoluteUrl('/images/brand/logo.png'),
        ...(site.email ? { email: site.email } : {}),
        ...(site.phoneHref ? { telephone: site.phoneHref } : {}),
        ...(profiles.length ? { sameAs: profiles } : {}),
      },
      {
        '@type': 'WebSite',
        name: site.name,
        url: SITE_URL,
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  }
}

export default async function Home() {
  const data = await getHomeData(createAdminClient())
  const site = await getStoreContact()
  // Text, photos and on/off switches from the dashboard (Homepage Sections).
  const page = data.sections

  const videoAt = (slot) =>
    data.videoSection.placement === slot ? (
      <ShoppableVideoSection
        videos={data.videos}
        title={data.videoSection.title}
        subtitle={data.videoSection.subtitle}
        instagramUrl={data.videoSection.instagramUrl || undefined}
      />
    ) : null

  return (
    // The home page keeps wider gaps between its sections than other pages.
    <main className="overflow-x-hidden bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))] [&_.sn-section]:!pt-10 md:[&_.sn-section]:!pt-16">
      <JsonLd data={siteSchema(site)} />
      <Header />
      <Hero banners={data.heroBanners} points={page.hero_extras.points} />
      {page.trust.visible && (
        <TrustStrip
          items={page.trust.items}
          freeShippingFrom={data.freeShippingFrom}
          onlinePayments={isRazorpayEnabled()}
        />
      )}
      {videoAt('after_hero')}
      {videoAt('after_trust_bar')}
      {page.categories.visible && (
        <CategoryGrid categories={data.categories} content={page.categories} />
      )}
      {page.featured.visible && <PromoBanner content={page.featured} />}
      {videoAt('before_products')}
      {page.best_sellers.visible && (
        <BestSellers products={data.bestSellers} content={page.best_sellers} />
      )}
      {videoAt('after_products')}
      {page.tiles.visible && <FeatureTiles tiles={page.tiles.items} />}
      {videoAt('after_why')}
      {page.season.visible && <PromoBanner content={page.season} align="right" />}
      {videoAt('after_oversized')}
      {page.story.visible && <StorySection content={page.story} />}
      {videoAt('after_stories')}
      {page.reviews.visible && <Testimonials reviews={data.reviews} content={page.reviews} />}
      <CustomerStories {...data.testimonials} />
      {videoAt('after_reviews')}
      {page.instagram.visible && (
        <InstagramStrip images={data.instagram} content={page.instagram} />
      )}
      {page.newsletter.visible && <Newsletter content={page.newsletter} />}
      {videoAt('after_newsletter')}
      <Footer />
    </main>
  )
}
