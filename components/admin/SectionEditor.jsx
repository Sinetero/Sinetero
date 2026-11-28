'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react'
import { ImageKitUploadWidget } from '@/components/ImageKitUploadWidget'

const INPUT =
  'w-full rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const SMALL_BUTTON =
  'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-4 text-xs font-bold text-ink transition-colors hover:border-ink disabled:opacity-40'
const uploadOptions = (folder) => ({
  maxFiles: 1,
  folder,
  clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
})

function Switch({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-bold text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 cursor-pointer rounded accent-[#FDB714]"
      />
      {label}
    </label>
  )
}

function ImageField({ field, value, original, onChange, onError, folder }) {
  return (
    <div>
      <span className="mb-2 block text-sm font-extrabold text-ink">{field.label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-cream-line bg-ink sm:w-44">
          {value && (
            <Image
              src={value}
              alt={`${field.label} preview`}
              fill
              unoptimized
              sizes="176px"
              className="object-contain"
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <ImageKitUploadWidget
            options={uploadOptions(folder)}
            onSuccess={(result) => onChange(result.url || result.info?.secure_url)}
            onError={onError}
          >
            {({ open, isUploading }) => (
              <button
                type="button"
                onClick={() => open()}
                disabled={isUploading}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                {isUploading ? 'Uploading...' : 'Change Photo'}
              </button>
            )}
          </ImageKitUploadWidget>
          {original && value !== original && (
            <button type="button" onClick={() => onChange(original)} className={SMALL_BUTTON}>
              <RotateCcw className="h-4 w-4" />
              Default Photo
            </button>
          )}
        </div>
      </div>
      {field.hint && <p className="mt-2 text-xs text-muted">{field.hint}</p>}
    </div>
  )
}

// One input of the form; lists show their own fields for every entry.
function Field({ field, value, original, onChange, onError, folder }) {
  if (field.type === 'image') {
    return (
      <ImageField
        field={field}
        value={value}
        original={original}
        onChange={onChange}
        onError={onError}
        folder={folder}
      />
    )
  }

  if (field.type === 'toggle') {
    return <Switch checked={value} onChange={onChange} label={field.label} />
  }

  if (field.type === 'list') {
    const setEntry = (index, key, next) =>
      onChange(value.map((item, i) => (i === index ? { ...item, [key]: next } : item)))
    const blank = () => Object.fromEntries(field.fields.map(({ key }) => [key, '']))

    return (
      <div>
        <span className="mb-2 block text-sm font-extrabold text-ink">{field.label}</span>
        {field.hint && <p className="mb-2 text-xs text-muted">{field.hint}</p>}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] items-start gap-3">
          {value.map((item, index) => (
            <div key={index} className="rounded-2xl border border-cream-line bg-cream p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="rounded-full bg-[#FFF0C7] px-3 py-1 text-xs font-extrabold text-ink">
                  {field.itemName} {index + 1}
                </span>
                {!field.fixed && (
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((_, i) => i !== index))}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {field.fields.map((inner) => (
                  <Field
                    key={inner.key}
                    field={inner}
                    value={item[inner.key]}
                    original={original?.[index]?.[inner.key]}
                    onChange={(next) => setEntry(index, inner.key, next)}
                    onError={onError}
                    folder={folder}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        {!field.fixed && value.length < field.max && (
          <button
            type="button"
            onClick={() => onChange([...value, blank()])}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cream-line py-3 text-sm font-bold text-ink hover:border-gold-bright"
          >
            <Plus className="h-4 w-4" />
            Add {field.itemName}
          </button>
        )}
      </div>
    )
  }

  const shared = {
    value,
    maxLength: field.max,
    onChange: (e) => onChange(e.target.value),
  }

  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-extrabold text-ink">{field.label}</span>
        {field.max && (
          <span className="text-[11px] text-muted">
            {value.length}/{field.max}
          </span>
        )}
      </span>
      {field.type === 'textarea' ? (
        <textarea {...shared} rows={3} className={`${INPUT} resize-y py-3 leading-relaxed`} />
      ) : (
        <input {...shared} type="text" className={`${INPUT} h-11`} />
      )}
      {field.hint && <span className="mt-1.5 block text-xs text-muted">{field.hint}</span>}
    </label>
  )
}

// A page edited section by section, with one tab per section.
export default function SectionEditor({
  name,
  sections,
  defaults,
  initialPage,
  onSave,
  viewHref,
  folder,
}) {
  const [page, setPage] = useState(initialPage)
  const [tab, setTab] = useState(sections[0].key)
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState(null)
  const [saving, startSaving] = useTransition()

  const setSection = (key, change) => {
    setMessage(null)
    setChanged(true)
    setPage((current) => ({ ...current, [key]: { ...current[key], ...change } }))
  }

  const uploadFailed = () => setMessage({ ok: false, text: 'Upload failed. Please try again.' })

  const save = (event) => {
    event.preventDefault()
    setMessage(null)
    startSaving(async () => {
      try {
        const result = await onSave(page)
        if (!result.success) {
          setMessage({ ok: false, text: result.error })
          // Open the tab the problem is in.
          const wrong = sections.find(({ title }) => result.error.startsWith(`${title}:`))
          if (wrong) setTab(wrong.key)
          return
        }
        setPage(result.page)
        setChanged(false)
        setMessage({ ok: true, text: `Saved. The ${name.toLowerCase()} is updated.` })
      } catch {
        setMessage({ ok: false, text: 'Could not save. Please try again.' })
      }
    })
  }

  const current = sections.find(({ key }) => key === tab)
  const section = page[tab]

  return (
    <form onSubmit={save} className="space-y-4">
      {sections.length > 1 && (
      <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-14 h-44 w-44 rounded-full bg-gold/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
              {name}
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold">Edit every section</p>
            <p className="mt-1 text-sm text-white/70">
              Choose a tab, change it, then press Save.
            </p>
          </div>
          <Link
            href={viewHref}
            target="_blank"
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
          >
            <ExternalLink className="h-4 w-4" />
            View Page
          </Link>
        </div>
      </section>
      )}

      {/* Tabs */}
      {sections.length > 1 && (
      <div
        role="tablist"
        aria-label={`${name} sections`}
        className="flex flex-wrap gap-2 rounded-2xl border border-cream-line bg-panel p-3"
      >
        {sections.map(({ key, title }) => {
          const active = tab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`section-tab-${key}`}
              aria-selected={active}
              aria-controls="section-panel"
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors ${
                active
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-cream-line bg-white text-ink hover:border-ink'
              }`}
            >
              {title}
              {!page[key].visible && (
                <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">
                  Hidden
                </span>
              )}
            </button>
          )
        })}
      </div>
      )}

      <fieldset disabled={saving}>
        <div
          role="tabpanel"
          id="section-panel"
          aria-labelledby={`section-tab-${tab}`}
          key={tab}
          className="animate-fade-in space-y-4 rounded-3xl border border-cream-line bg-panel p-4 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-line pb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink">{current.title}</h2>
              <span className="mt-2 block h-1 w-12 rounded-full bg-gold" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Put back the original text of "${current.title}"?`)) {
                  setSection(tab, defaults[tab])
                }
              }}
              className={SMALL_BUTTON}
            >
              <RotateCcw className="h-4 w-4" />
              Reset Section
            </button>
          </div>

          {!current.alwaysShown && (
            <Switch
              checked={section.visible}
              onChange={(visible) => setSection(tab, { visible })}
              label="Show this section on the page"
            />
          )}
          {current.note && <p className="text-xs font-semibold text-muted">{current.note}</p>}

          <div className="grid items-start gap-4 lg:grid-cols-2">
            {current.fields.map((field) => (
              <div
                key={field.key}
                className={['list', 'textarea'].includes(field.type) ? 'lg:col-span-2' : ''}
              >
                <Field
                  field={field}
                  value={section[field.key]}
                  original={defaults[tab][field.key]}
                  onChange={(value) => setSection(tab, { [field.key]: value })}
                  onError={uploadFailed}
                  folder={folder}
                />
              </div>
            ))}
          </div>
        </div>
      </fieldset>

      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-cream-line bg-panel p-3 shadow-card sm:flex-row sm:items-center">
        <p
          role="status"
          className={`text-center text-sm font-semibold sm:mr-auto sm:pl-2 sm:text-left ${
            message ? (message.ok ? 'text-emerald-600' : 'text-red-600') : 'text-muted'
          }`}
        >
          {message?.text || (changed ? 'You have unsaved changes.' : 'No changes yet.')}
        </p>
        <button
          type="submit"
          disabled={saving || !changed}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-8 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </button>
      </div>
    </form>
  )
}
