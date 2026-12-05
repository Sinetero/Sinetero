import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { CartProvider } from '@/context/CartContext'
import { ToastProvider } from '@/context/ToastContext'
import CartFlyOverlay from '@/components/CartFlyOverlay'
import PageTransitionLoader from '@/components/PageTransitionLoader'
import FloatingActionButtons from '@/components/FloatingActionButtons'
import ScrollAnimations from '@/components/ScrollAnimations'
import { SiteProvider } from '@/components/SiteProvider'
import { getStoreContact } from '@/lib/storeContactServer'
import { SITE_URL } from '@/lib/seo'

const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
const display = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['500', '600', '700', '800'],
  display: 'swap',
})

const title = 'SINETERO | Modern Streetwear for Everyone'
const description =
  'SINETERO: premium hoodies, sweatshirts, jackets and more, where comfort meets contemporary style.'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  keywords: ['SINETERO', 'streetwear', 'hoodies', 'sweatshirts', 'jackets', 't-shirts', 'caps'],
  // No title here, so each page shares its own title and description.
  openGraph: { type: 'website', siteName: 'SINETERO', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
}

export const viewport = { themeColor: '#0B1727' }

export default async function RootLayout({ children }) {
  // Contact details saved in the dashboard (Store Contact).
  const site = await getStoreContact()

  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body className="bg-white font-body text-ink antialiased" suppressHydrationWarning>
        <SiteProvider site={site}>
          <ToastProvider>
            <CartProvider>
              {children}
              <PageTransitionLoader />
              <CartFlyOverlay />
              <FloatingActionButtons />
              <ScrollAnimations />
            </CartProvider>
          </ToastProvider>
        </SiteProvider>
      </body>
    </html>
  )
}
