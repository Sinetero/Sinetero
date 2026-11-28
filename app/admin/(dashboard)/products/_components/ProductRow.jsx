'use client'

import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import { deleteProduct } from '@/actions/products'
import { useState, useTransition } from 'react'

export default function ProductRow({ product }) {
  const [isPending, startTransition] = useTransition()
  const [deleted, setDeleted] = useState(false)

  if (deleted) return null

  const displayImage = product.image_url || product.featured_image_url

  return (
    <tr className="hover:bg-panel/50 transition-colors">
      <td className="px-6 py-3.5">
        <div className="flex items-center gap-3">
          {displayImage ? (
            <img
              src={displayImage}
              alt={product.name}
              className="w-10 h-10 rounded-lg object-cover bg-cream-deep"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-cream-deep flex items-center justify-center text-ink/40 text-xs font-medium">
              IMG
            </div>
          )}
          <div>
            <p className="text-sm font-medium text-ink">{product.name}</p>
            <p className="text-xs text-ink/40 mt-0.5">/{product.slug}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-3.5">
        {product.categories ? (
          <span className="text-sm text-ink/60">{product.categories.name}</span>
        ) : (
          <span className="text-xs text-ink/40 italic">Uncategorized</span>
        )}
      </td>
      <td className="px-6 py-3.5">
        {product.badge ? (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
              product.badge.toLowerCase().includes('hot') ||
              product.badge.toLowerCase().includes('bestseller')
                ? 'bg-[#FFF3DB] text-[#EE9209] border border-[#EE9209]/30'
                : product.badge.toLowerCase().includes('new')
                  ? 'bg-[#FFF0C7] text-[#9A6400] border border-[#FDB714]/30'
                  : product.badge.toLowerCase().includes('trend')
                    ? 'bg-[#E4EDF9] text-[#1F4B86] border border-[#2F66AD]/30'
                    : product.badge.toLowerCase().includes('exclus') ||
                        product.badge.toLowerCase().includes('limit')
                      ? 'bg-[#E4EDF9] text-[#1F4B86] border border-[#1F4B86]/30'
                      : 'bg-orange-100 text-orange-700'
            }`}
          >
            {product.badge}
          </span>
        ) : (
          <span className="text-xs text-ink/40 italic">None</span>
        )}
      </td>
      <td className="px-6 py-3.5">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            product.is_active ? 'bg-green-100 text-green-700' : 'bg-cream-deep text-ink/60'
          }`}
        >
          {product.is_active ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td className="px-6 py-3.5 text-sm text-ink/60">
        {new Date(product.created_at).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}
      </td>
      <td className="px-6 py-3.5">
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/products/${product.id}/edit`}
            className="p-2 rounded-lg text-ink/40 hover:text-orange-600 hover:bg-orange-50 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </Link>
          <button
            disabled={isPending}
            onClick={() => {
              if (
                confirm(
                  'Are you sure? This will also delete all variants, images, and FAQs for this product.'
                )
              ) {
                startTransition(async () => {
                  const result = await deleteProduct(product.id)
                  if (result.success) setDeleted(true)
                })
              }
            }}
            className="p-2 rounded-lg text-ink/40 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  )
}
