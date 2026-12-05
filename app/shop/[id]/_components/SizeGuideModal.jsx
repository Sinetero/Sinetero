'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Info, X } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { MEASUREMENTS } from '@/lib/sizeGuide'

// The Size Guide popup for products without their own chart picture. Shows the
// table saved in the dashboard (Size Guide Page). Mounted only while open.
export default function SizeGuideModal({ guide, onClose }) {
  const closeRef = useRef(null)
  const rows = guide?.rows || []
  const { note_title: noteTitle, note, diagram_image: diagram } = guide || {}

  useEffect(() => {
    const opener = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      opener?.focus?.()
    }
  }, [onClose])

  // On <body>, so the fixed header and announcement bar cannot cover it.
  return createPortal(
    <div
      className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id="size-guide-title" className="font-display text-xl font-extrabold text-ink">
            Size Guide
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
          {rows.length > 0 ? (
            <>
              {diagram && (
                <div className="rounded-2xl bg-cream p-3">
                  <div className="relative mx-auto aspect-[1122/1143] w-full max-w-[220px]">
                    <SmartImage
                      src={diagram}
                      alt="Hoodie showing where to measure chest, waist and sleeve"
                      className="!object-contain"
                    />
                  </div>
                </div>
              )}

              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full text-center">
                  <thead className="bg-ink text-white">
                    <tr>
                      <th scope="col" className="px-2 py-3 text-xs font-extrabold">
                        Size
                      </th>
                      {MEASUREMENTS.map(([name, label]) => (
                        <th key={name} scope="col" className="px-1 py-3 text-xs font-extrabold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.size} className="border-t border-border even:bg-cream">
                        <th scope="row" className="px-2 py-2.5">
                          <span className="inline-flex min-w-[44px] justify-center rounded-full bg-[#FFF0C7] px-2 py-1 text-xs font-extrabold text-ink">
                            {row.size}
                          </span>
                        </th>
                        {MEASUREMENTS.map(([name]) => (
                          <td
                            key={name}
                            className="whitespace-nowrap px-1 py-2.5 text-xs font-semibold text-ink sm:text-sm"
                          >
                            {row[name]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center">
              <p className="font-display text-xl font-extrabold text-ink">Size chart coming soon</p>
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
            <p className="flex items-center gap-3 rounded-2xl bg-[#FFF3D1] p-4 text-sm text-ink">
              <Info className="h-5 w-5 shrink-0" strokeWidth={2.6} />
              <span className="min-w-0 break-words">
                {noteTitle && <strong>{noteTitle} </strong>}
                {note}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
