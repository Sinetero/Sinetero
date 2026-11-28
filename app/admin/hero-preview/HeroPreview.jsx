'use client'

import { useEffect, useRef, useState } from 'react'
import Hero from '@/components/home/Hero'

// Draws the real home page banner with whatever the editor sends, saved or not.
export default function HeroPreview() {
  const [data, setData] = useState(null)
  const box = useRef(null)

  useEffect(() => {
    const receive = (event) => {
      // Only the dashboard on this same website may send content here.
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      if (event.data?.type === 'hero-preview') setData(event.data)
    }
    window.addEventListener('message', receive)
    window.parent.postMessage({ type: 'hero-preview-ready' }, window.location.origin)
    return () => window.removeEventListener('message', receive)
  }, [])

  // The editor needs the height to size the preview box.
  useEffect(() => {
    const element = box.current
    if (!element) return
    const report = () =>
      window.parent.postMessage(
        { type: 'hero-preview-height', height: element.offsetHeight },
        window.location.origin
      )
    const observer = new ResizeObserver(report)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={box} className="bg-ink max-md:[&>section]:min-h-[760px]">
      {data && <Hero banners={[data.banner]} points={data.points} />}
    </div>
  )
}
