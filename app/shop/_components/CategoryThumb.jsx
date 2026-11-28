import { LayoutGrid } from 'lucide-react'
import SmartImage from '@/components/SmartImage'

// The small category photo used in the shop filters. A category without a photo
// shows a grid icon instead.
export default function CategoryThumb({ src, className = 'h-12 w-12 rounded-lg' }) {
  return (
    <span className={`relative flex shrink-0 overflow-hidden bg-cream-deep ${className}`}>
      {src ? (
        <SmartImage src={src} alt="" sizes="96px" className="object-top" />
      ) : (
        <LayoutGrid className="m-auto h-4 w-4 text-gold" />
      )}
    </span>
  )
}
