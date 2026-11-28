'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { ExternalLink, FolderTree, ImagePlus, Loader2, Save, Trash2 } from 'lucide-react'
import SmartImage from '@/components/SmartImage'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'
import { createCategory, updateCategory } from '@/actions/categories'
import { useToast } from '@/context/ToastContext'

const CARD = 'rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-6'
const INPUT =
  'w-full min-w-0 rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const LABEL = 'mb-2 block text-sm font-extrabold text-ink'

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default function CategoryForm({ category }) {
  const isEditing = Boolean(category)
  const { showToast } = useToast()
  const [state, formAction] = useActionState(isEditing ? updateCategory : createCategory, {})
  const [pending, startTransition] = useTransition()

  const [name, setName] = useState(category?.name || '')
  const [description, setDescription] = useState(category?.description || '')
  const [imageUrl, setImageUrl] = useState(category?.image_url || '')
  const [link, setLink] = useState('')
  const [active, setActive] = useState(category?.is_active ?? true)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (state.error) showToast(state.error, 'error')
  }, [state, showToast])

  const slug = slugify(name)
  const linkUsable = /^https:\/\/\S+$/.test(link.trim())

  // Submitted by hand, so what was typed stays on screen if saving fails.
  const submit = (event) => {
    event.preventDefault()
    if (pending || uploading || !slug) return
    const data = new FormData(event.currentTarget)
    startTransition(() => formAction(data))
  }

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
              <FolderTree className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
                {isEditing ? 'Edit category' : 'New category'}
              </p>
              <h1 className="break-words font-display text-2xl font-extrabold">
                {name.trim() || 'Untitled category'}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/categories"
              className="rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
            >
              All Categories
            </Link>
            {isEditing && (
              <a
                href={`/shop?category=${category.slug || category.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
              >
                <ExternalLink className="h-4 w-4" />
                View in Shop
              </a>
            )}
          </div>
        </div>
      </section>

      <form onSubmit={submit} className="space-y-4">
        {isEditing && <input type="hidden" name="id" value={category.id} />}
        <input type="hidden" name="image_url" value={imageUrl} />

        {state.error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
          >
            {state.error}
          </p>
        )}

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-4">
            <div className={`${CARD} space-y-4`}>
              <h2 className="font-display text-lg font-extrabold text-ink">Details</h2>
              <div>
                <label htmlFor="category-name" className={LABEL}>
                  Category name
                </label>
                <input
                  id="category-name"
                  name="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Hoodies"
                  className={`${INPUT} h-12`}
                />
                <p className="mt-1.5 break-all text-xs text-muted">
                  {slug
                    ? `Shop link: /shop?category=${slug}`
                    : 'The shop link is made from the name.'}
                </p>
              </div>
              <div>
                <label htmlFor="category-description" className={LABEL}>
                  Description ({description.length}/1000)
                </label>
                <textarea
                  id="category-description"
                  name="description"
                  rows={4}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A short line about this category."
                  className={`${INPUT} resize-y py-3 leading-relaxed`}
                />
                <p className="mt-1.5 text-xs text-muted">
                  Optional. It is kept here and is not shown on the website.
                </p>
              </div>
            </div>

            <label
              className={`${CARD} relative flex cursor-pointer items-center justify-between gap-4`}
            >
              <span className="min-w-0">
                <span className="block text-sm font-extrabold text-ink">Show on website</span>
                <span className="block text-xs text-muted">
                  {active
                    ? 'Customers can see it in the menu and shop filters.'
                    : 'Hidden from customers. Nothing is deleted.'}
                </span>
              </span>
              <input
                type="checkbox"
                name="is_active"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="relative h-7 w-12 shrink-0 rounded-full bg-ink/25 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/40"
              />
            </label>
          </div>

          {/* Picture and how it looks on the website */}
          <div className={`${CARD} space-y-4`}>
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink">Picture</h2>
              <p className="text-xs text-muted">Square pictures work best, for example 1000 × 1000 px.</p>
            </div>

            <ImageKitUploadWidget
              options={{
                maxFiles: 1,
                folder: 'sinetero/categories',
                clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
              }}
              onSuccess={(result) => {
                setImageUrl(result.url)
                setUploading(false)
              }}
              onOpen={() => setUploading(true)}
              onError={() => setUploading(false)}
              onClose={() => setUploading(false)}
            >
              {({ open, isUploading }) => {
                const busy = uploading || isUploading
                return (
                  <div className="mx-auto w-full max-w-sm">
                    <button
                      type="button"
                      onClick={() => open()}
                      disabled={busy || pending}
                      aria-label={imageUrl ? 'Change picture' : 'Upload picture'}
                      className="group relative block aspect-square w-full overflow-hidden rounded-2xl border-2 border-dashed border-cream-line bg-cream hover:border-gold-bright"
                    >
                      {imageUrl && <SmartImage src={imageUrl} alt="" sizes="384px" />}
                      <span
                        className={`absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm font-bold ${
                          imageUrl
                            ? `bg-ink/55 text-white ${busy ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`
                            : 'text-ink'
                        }`}
                      >
                        {busy ? (
                          <Loader2 className="h-7 w-7 animate-spin" />
                        ) : (
                          <ImagePlus className="h-7 w-7" />
                        )}
                        {busy ? 'Uploading...' : imageUrl ? 'Change Picture' : 'Upload Picture'}
                      </span>
                    </button>
                    {imageUrl && (
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => open()}
                          disabled={busy || pending}
                          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-ink text-xs font-bold text-white hover:bg-gold hover:text-ink disabled:opacity-50"
                        >
                          <ImagePlus className="h-4 w-4" />
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageUrl('')}
                          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-red-600 hover:border-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )
              }}
            </ImageKitUploadWidget>

            {!imageUrl && (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                  placeholder="Or paste an https:// picture link"
                  aria-label="Picture link"
                  className={`${INPUT} h-11`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl(link.trim())
                    setLink('')
                  }}
                  disabled={!linkUsable}
                  className="h-11 shrink-0 rounded-xl bg-ink px-5 text-xs font-bold text-white hover:bg-gold hover:text-ink disabled:opacity-40"
                >
                  Use
                </button>
              </div>
            )}

            {imageUrl && (
              <div className="border-t border-cream-line pt-4">
                <p className="text-sm font-extrabold text-ink">On the website</p>
                <div className="mt-3 flex items-end justify-center gap-6">
                  <figure className="w-36">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-cream">
                      <SmartImage src={imageUrl} alt="" sizes="144px" />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-ink/75 px-2 py-2 text-center text-sm font-bold text-white">
                        {name.trim() || 'Category'}
                      </span>
                    </div>
                    <figcaption className="mt-1.5 text-center text-xs text-muted">
                      Home page
                    </figcaption>
                  </figure>
                  <figure className="text-center">
                    <div className="relative mx-auto h-16 w-16 overflow-hidden rounded-full border-2 border-gold-bright bg-cream">
                      <SmartImage src={imageUrl} alt="" sizes="64px" />
                    </div>
                    <figcaption className="mt-1.5 text-xs text-muted">Shop filter</figcaption>
                  </figure>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Save */}
        <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
          <p
            role="status"
            className="text-center text-sm font-semibold text-muted sm:mr-auto sm:pl-2 sm:text-left"
          >
            {slug ? 'Ready to save.' : 'Type a category name.'}
          </p>
          <Link
            href="/admin/categories"
            className="flex h-11 items-center justify-center rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink hover:border-ink"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={pending || uploading || !slug}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isEditing ? 'Update Category' : 'Create Category'}
          </button>
        </div>
      </form>
    </div>
  )
}
