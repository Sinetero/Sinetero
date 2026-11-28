'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ExternalLink,
  FolderTree,
  Home,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import Overlay from '@/components/admin/Overlay'
import { deleteCategory, toggleCategoryStatus } from '@/actions/categories'
import { useToast } from '@/context/ToastContext'
import AllProductsImageCard from './AllProductsImageCard'

// The home page has room for this many categories.
const HOME_LIMIT = 6

function productText({ productCount, liveCount }) {
  if (productCount === null) return 'Product count not available'
  if (!productCount) return 'No products yet'
  const all = `${productCount} ${productCount === 1 ? 'product' : 'products'}`
  return liveCount === productCount ? all : `${all}, ${liveCount} live`
}

export default function CategoryManager({
  initialCategories = [],
  allProductsImage,
  shownOnHome = true,
}) {
  const { showToast } = useToast()
  const [categories, setCategories] = useState(initialCategories)
  const [savingId, setSavingId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const live = categories.filter((c) => c.is_active !== false)
  const onHome = new Set(shownOnHome ? live.slice(0, HOME_LIMIT).map((c) => c.id) : [])

  const change = (id, values) =>
    setCategories((list) => list.map((c) => (c.id === id ? { ...c, ...values } : c)))

  const toggle = async (category) => {
    const visible = category.is_active === false
    setSavingId(category.id)
    try {
      const result = await toggleCategoryStatus(category.id, visible)
      if (result.success) {
        change(category.id, { is_active: visible })
        showToast(`${category.name} is ${visible ? 'live on the website' : 'hidden'}.`, 'success')
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not save. Please try again.', 'error')
    }
    setSavingId(null)
  }

  const remove = async () => {
    setDeleting(true)
    try {
      const result = await deleteCategory(toDelete.id)
      if (result.success) {
        setCategories((list) => list.filter((c) => c.id !== toDelete.id))
        showToast(`${toDelete.name} deleted.`, 'success')
        setToDelete(null)
      } else {
        showToast(result.error, 'error')
      }
    } catch {
      showToast('Could not delete the category. Please try again.', 'error')
    }
    setDeleting(false)
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink">
              <FolderTree className="h-7 w-7" />
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold">
                {categories.length} {categories.length === 1 ? 'category' : 'categories'}
              </p>
              <p className="text-sm text-white/70">
                {live.length} live, {categories.length - live.length} hidden
              </p>
            </div>
          </div>
          <Link
            href="/admin/categories/new"
            className="flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-extrabold text-ink transition-colors hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            Add Category
          </Link>
        </div>
      </section>

      <AllProductsImageCard imageUrl={allProductsImage} />

      <p className="px-1 text-sm text-muted">
        {shownOnHome
          ? `The home page shows the first ${HOME_LIMIT} live categories, in the order below.`
          : 'The category section is switched off on the home page.'}{' '}
        Use square pictures, for example 1000 × 1000 px.
      </p>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4">
        {categories.map((category) => {
          const visible = category.is_active !== false
          const saving = savingId === category.id
          return (
            <li
              key={category.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-cream-line bg-panel shadow-xs transition-shadow hover:shadow-card"
            >
              <Link
                href={`/admin/categories/${category.id}/edit`}
                prefetch={false}
                aria-label={`Edit ${category.name}`}
                className="group relative block aspect-square overflow-hidden bg-cream"
              >
                {category.image_url ? (
                  <SmartImage
                    src={category.image_url}
                    alt=""
                    sizes="(max-width: 640px) 100vw, 360px"
                    className={`transition-transform duration-500 group-hover:scale-105 ${
                      visible ? '' : 'opacity-50 grayscale'
                    }`}
                  />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-2 text-sm font-bold text-muted">
                    <ImagePlus className="h-8 w-8" />
                    Add a picture
                  </span>
                )}
                {onHome.has(category.id) && (
                  <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-ink shadow-xs">
                    <Home className="h-3.5 w-3.5" />
                    Home page
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-extrabold text-ink">
                      {category.name}
                    </h2>
                    <p
                      className={`text-xs font-semibold ${
                        category.productCount === 0 ? 'text-amber-700' : 'text-muted'
                      }`}
                    >
                      {productText(category)}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={visible}
                    aria-label={`Show ${category.name} on the website`}
                    onClick={() => toggle(category)}
                    disabled={Boolean(savingId)}
                    className="flex shrink-0 flex-col items-center gap-1 disabled:opacity-60"
                  >
                    <span
                      className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                        visible ? 'justify-end bg-emerald-500' : 'justify-start bg-ink/25'
                      }`}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white shadow">
                        {saving && <Loader2 className="h-3 w-3 animate-spin text-ink" />}
                      </span>
                    </span>
                    <span className="text-[11px] font-extrabold text-ink">
                      {visible ? 'Live' : 'Hidden'}
                    </span>
                  </button>
                </div>

                <div className="mt-auto flex gap-2">
                  <Link
                    href={`/admin/categories/${category.id}/edit`}
                    prefetch={false}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Link>
                  <Link
                    href={`/shop?category=${category.slug || category.id}`}
                    target="_blank"
                    prefetch={false}
                    aria-label={`View ${category.name} in the shop`}
                    title="View in shop"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-ink hover:border-ink"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setToDelete(category)}
                    aria-label={`Delete ${category.name}`}
                    title="Delete"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 hover:border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          )
        })}
        <li className="flex">
          <Link
            href="/admin/categories/new"
            className="flex min-h-[220px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-cream-line bg-panel text-ink transition-colors hover:border-gold-bright"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7]">
              <Plus className="h-7 w-7" />
            </span>
            <span className="font-display text-base font-extrabold">Add Category</span>
          </Link>
        </li>
      </ul>

      {toDelete && (
        <Overlay onClose={() => !deleting && setToDelete(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="w-full max-w-sm rounded-3xl bg-panel p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </span>
            <h2
              id="delete-category-title"
              className="mt-4 break-words font-display text-lg font-extrabold text-ink"
            >
              Delete “{toDelete.name}”?
            </h2>
            <p className="mt-2 text-sm text-muted">
              {toDelete.productCount === 0
                ? 'It has no products. '
                : toDelete.productCount === null
                  ? 'Its products will be left without a category. '
                  : `Its ${toDelete.productCount === 1 ? 'product' : `${toDelete.productCount} products`} will be left without a category. `}
              This cannot be undone. To only take it off the website, switch it to Hidden instead.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setToDelete(null)}
                disabled={deleting}
                className="h-11 rounded-xl border border-cream-line bg-white text-sm font-bold text-ink hover:border-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}
