import Link from 'next/link'
import { Info, Layers, Ruler, Shirt } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SmartImage from '@/components/SmartImage'
import WaveBanner from '@/components/WaveBanner'
import { HoodieIcon } from '@/components/about/ValueIcons'
import { MEASUREMENTS, readSizeGuide } from '@/lib/sizeGuide'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Size Guide | SINETERO',
  description: 'Find your size with the SINETERO chest, waist and sleeve measurements.',
  alternates: { canonical: '/size-guide' },
}

const COLUMNS = [
  [Layers, 'Size'],
  [Shirt, 'Chest (cm)'],
  [Ruler, 'Waist (cm)'],
  [HoodieIcon, 'Sleeve (cm)'],
]

export default async function SizeGuidePage() {
  // Everything here is managed in the dashboard (Size Guide Page).
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('settings')
    .select('announcements')
    .eq('id', 'site_settings')
    .maybeSingle()
  if (error) console.error('Could not read the size guide:', error)
  const guide = readSizeGuide(data)
  const { rows, note_title: noteTitle, note } = guide

  return (
    <div className="min-h-screen bg-cream pt-[calc(66px+var(--announcement-h,0px))] md:pt-[calc(76px+var(--announcement-h,0px))]">
      <Header />

      <main className="pb-16">
        <WaveBanner
          eyebrow={guide.eyebrow}
          title={
            <>
              {guide.title} <span className="text-gold-bright">{guide.accent}</span>
            </>
          }
          text={guide.subtitle}
          image={guide.banner_image}
        />

        {/* Diagram and chart */}
        <section className="sn-section">
          <div className="grid gap-5 rounded-3xl border border-border bg-white p-3 shadow-soft sm:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] lg:gap-7">
            <div className="flex items-center justify-center rounded-2xl bg-cream p-4 sm:p-6">
              <div className="relative mx-auto aspect-[1122/1143] w-full max-w-[420px]">
                <SmartImage
                  src={guide.diagram_image}
                  alt="Hoodie showing where to measure chest, waist and sleeve"
                  priority
                  highRes
                  className="!object-contain drop-shadow-[0_14px_16px_rgba(11,23,39,0.18)]"
                />
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-center gap-5">
              {rows.length > 0 ? (
                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full text-center">
                    <thead className="bg-ink text-white">
                      <tr>
                        {COLUMNS.map(([Icon, label]) => (
                          <th key={label} scope="col" className="px-1 py-4 sm:px-4 sm:py-5">
                            <span className="flex flex-col items-center justify-center gap-1.5 text-xs font-extrabold sm:flex-row sm:gap-3 sm:text-base">
                              <Icon className="h-5 w-5 text-gold-bright sm:h-7 sm:w-7" />
                              <span className="sm:whitespace-nowrap">{label}</span>
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.size} className="border-t border-border even:bg-cream">
                          <th scope="row" className="px-1 py-3 sm:px-4 sm:py-4">
                            <span className="inline-flex min-w-[44px] justify-center rounded-full bg-[#FFF0C7] px-2 py-1.5 text-xs sm:px-3 sm:text-sm font-extrabold text-ink sm:min-w-[84px]">
                              {row.size}
                            </span>
                          </th>
                          {MEASUREMENTS.map(([name]) => (
                            <td
                              key={name}
                              className="whitespace-nowrap px-1 py-3 text-xs font-semibold text-ink sm:px-4 sm:py-4 sm:text-lg"
                            >
                              {row[name]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center">
                  <p className="font-display text-xl font-extrabold text-ink">
                    Size chart coming soon
                  </p>
                  <p className="mt-2 text-sm text-muted">Need help with your size? We can help.</p>
                  <Link
                    href="/contact"
                    prefetch={false}
                    className="mt-4 inline-flex rounded-full bg-gold px-6 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white"
                  >
                    Contact Us
                  </Link>
                </div>
              )}

              {(noteTitle || note) && (
                <p className="flex items-center gap-4 rounded-2xl bg-[#FFF3D1] p-4 text-sm text-ink sm:p-5 sm:text-base">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold">
                    <Info className="h-5 w-5" strokeWidth={2.6} />
                  </span>
                  <span className="min-w-0 break-words">
                    {noteTitle && <strong>{noteTitle} </strong>}
                    {note}
                  </span>
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
