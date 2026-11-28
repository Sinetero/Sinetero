'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'

// The screen widths the preview pretends to be.
const WIDTHS = { desktop: 1440, mobile: 390 }

// The real banner in a frame, so it looks exactly as on the website.
export default function BannerPreview({ banner, points }) {
  const frame = useRef(null)
  const box = useRef(null)
  const [device, setDevice] = useState('desktop')
  const [height, setHeight] = useState(750)
  const [space, setSpace] = useState(0)

  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'hero-preview', banner, points },
      window.location.origin
    )
  }, [banner, points])

  useEffect(() => {
    const receive = (event) => {
      if (event.origin !== window.location.origin) return
      if (event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'hero-preview-ready') send()
      if (event.data?.type === 'hero-preview-height' && event.data.height > 0) {
        setHeight(event.data.height)
      }
    }
    window.addEventListener('message', receive)
    send()
    return () => window.removeEventListener('message', receive)
  }, [send])

  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setSpace(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const width = WIDTHS[device]
  const scale = space ? Math.min(1, space / width) : 0

  return (
    <section className="rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-extrabold text-ink">Preview</h2>
          <p className="text-xs text-muted">How it looks on the website. Save to publish.</p>
        </div>
        <div className="flex gap-2">
          {[
            ['desktop', Monitor, 'Desktop'],
            ['mobile', Smartphone, 'Mobile'],
          ].map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={device === key}
              onClick={() => setDevice(key)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors ${
                device === key
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div ref={box} className="mt-4 w-full overflow-hidden">
        <div
          className={`mx-auto overflow-hidden bg-ink ${
            device === 'mobile' ? 'rounded-[28px] border-8 border-ink shadow-card' : 'rounded-2xl'
          }`}
          style={{
            width: width * scale + (device === 'mobile' ? 16 : 0),
            height: height * scale + (device === 'mobile' ? 16 : 0),
            maxWidth: '100%',
          }}
        >
          {/* It cannot be clicked: this is only a picture of the banner. */}
          <iframe
            ref={frame}
            src="/admin/hero-preview"
            title="Banner preview"
            onLoad={send}
            tabIndex={-1}
            scrolling="no"
            className="pointer-events-none origin-top-left border-0"
            style={{ width, height, transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </section>
  )
}
