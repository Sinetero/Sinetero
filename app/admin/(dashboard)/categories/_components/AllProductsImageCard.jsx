'use client'

import { useState, useTransition } from 'react'
import { ImagePlus, Loader2, RotateCcw } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { updateAllProductsImage } from '@/actions/admin/allProductsImage'
import { DEFAULT_ALL_PRODUCTS_IMAGE } from '@/lib/assets'
import { useToast } from '@/context/ToastContext'

export default function AllProductsImageCard({ imageUrl }) {
  const { showToast } = useToast()
  const [image, setImage] = useState(imageUrl || DEFAULT_ALL_PRODUCTS_IMAGE)
  const [saving, startSaving] = useTransition()

  // An empty address brings back the default picture.
  const save = (url) => {
    startSaving(async () => {
      try {
        const result = await updateAllProductsImage(url)
        if (!result.success) {
          showToast(result.error, 'error')
          return
        }
        setImage(url || DEFAULT_ALL_PRODUCTS_IMAGE)
        showToast('The shop page now shows this picture.', 'success')
      } catch {
        showToast('Could not save the picture. Please try again.', 'error')
      }
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-cream-line bg-panel p-4 shadow-xs">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-gold-bright bg-cream">
        <SmartImage src={image} alt="All Products picture" sizes="80px" />
      </div>
      <div className="min-w-[200px] flex-1">
        <h2 className="font-display text-base font-extrabold text-ink">All Products picture</h2>
        <p className="text-sm text-muted">
          The round picture next to “All Products” in the shop filters.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ImageKitUploadWidget
          options={{
            maxFiles: 1,
            folder: 'sinetero/categories',
            clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
          }}
          onSuccess={(result) => save(result.url)}
          onError={() => showToast('Upload failed. Please try again.', 'error')}
        >
          {({ open, isUploading }) => (
            <button
              type="button"
              onClick={() => open()}
              disabled={saving || isUploading}
              className="flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-50"
            >
              {saving || isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              Change Picture
            </button>
          )}
        </ImageKitUploadWidget>
        {image !== DEFAULT_ALL_PRODUCTS_IMAGE && (
          <button
            type="button"
            onClick={() => save('')}
            disabled={saving}
            className="flex h-11 items-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink hover:border-ink disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Default
          </button>
        )}
      </div>
    </div>
  )
}
