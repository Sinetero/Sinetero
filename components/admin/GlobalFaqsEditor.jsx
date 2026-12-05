'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  addGlobalFaq,
  updateGlobalFaq,
  deleteGlobalFaq,
  updateGlobalFaqOrders,
} from '@/actions/global_faqs'
import Dropdown from '@/components/admin/Dropdown'
import { useToast } from '@/context/ToastContext'
import { FAQ_CATEGORIES, MAX_FAQ_ANSWER, MAX_FAQ_QUESTION } from '@/lib/faqCategories'

const INPUT =
  'w-full rounded-xl border border-cream-line bg-white px-4 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20'
const PRIMARY =
  'flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
const SECONDARY =
  'flex h-11 items-center justify-center gap-2 rounded-xl border border-cream-line bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-ink'
const ORDER_BUTTON =
  'flex h-7 w-9 items-center justify-center rounded-lg text-ink transition-colors hover:bg-[#FFF0C7] disabled:cursor-not-allowed disabled:opacity-25'
const FAILED = 'Something went wrong. Please try again.'

const categoryName = (key) => FAQ_CATEGORIES.find(([value]) => value === key)?.[1]

// The question, answer and category boxes, used to add and to edit.
function FaqFields({ faq }) {
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-2 block text-sm font-extrabold text-ink">Question</span>
        <input
          type="text"
          name="question"
          defaultValue={faq?.question || ''}
          maxLength={MAX_FAQ_QUESTION}
          placeholder="e.g. How long does delivery take?"
          required
          className={`${INPUT} h-12`}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-extrabold text-ink">Answer</span>
        <textarea
          name="answer"
          rows={3}
          defaultValue={faq?.answer || ''}
          maxLength={MAX_FAQ_ANSWER}
          placeholder="Write a clear, helpful answer..."
          required
          className={`${INPUT} resize-y py-3 leading-relaxed`}
        />
      </label>
      <div className="sm:max-w-xs">
        <span className="mb-2 block text-sm font-extrabold text-ink">Category</span>
        <Dropdown
          label="Category"
          name="category"
          defaultValue={faq?.category || ''}
          options={[
            { value: '', label: 'All Questions only' },
            ...FAQ_CATEGORIES.map(([value, label]) => ({ value, label })),
          ]}
        />
      </div>
    </div>
  )
}

export function GlobalFaqsEditor({ initialFaqs }) {
  const { showToast } = useToast()
  const [faqs, setFaqs] = useState(initialFaqs)
  const [isAdding, setIsAdding] = useState(false)
  const [openId, setOpenId] = useState(null)
  const [busy, setBusy] = useState(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const words = query.trim().toLowerCase()
  const filtering = Boolean(words) || category !== 'all'
  const shown = faqs.filter(
    (faq) =>
      (category === 'all' || faq.category === category) &&
      (!words || `${faq.question} ${faq.answer}`.toLowerCase().includes(words))
  )

  // Runs one save at a time and reports any failure.
  const run = async (key, action) => {
    setBusy(key)
    try {
      await action()
    } catch {
      showToast(FAILED, 'error')
    } finally {
      setBusy(null)
    }
  }

  const handleAdd = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    run('new', async () => {
      const res = await addGlobalFaq(formData)
      if (!res.success || !res.data) return showToast(res.error || FAILED, 'error')
      setFaqs((current) => [res.data, ...current])
      setIsAdding(false)
      showToast('Question added to your website.', 'success')
    })
  }

  const handleUpdate = (id) => (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    run(id, async () => {
      const res = await updateGlobalFaq(id, formData)
      if (!res.success || !res.data) return showToast(res.error || FAILED, 'error')
      setFaqs((current) => current.map((faq) => (faq.id === id ? res.data : faq)))
      setOpenId(null)
      showToast('Question updated.', 'success')
    })
  }

  const handleDelete = (faq) => {
    if (!window.confirm(`Delete this question?\n\n${faq.question}`)) return
    run(faq.id, async () => {
      const res = await deleteGlobalFaq(faq.id)
      if (!res.success) return showToast(res.error || FAILED, 'error')
      setFaqs((current) => current.filter((item) => item.id !== faq.id))
      showToast('Question deleted.', 'success')
    })
  }

  const move = (from, step) => {
    const before = faqs
    const next = [...faqs]
    const [item] = next.splice(from, 1)
    next.splice(from + step, 0, item)
    const ordered = next.map((faq, i) => ({ ...faq, display_order: i }))
    const changes = ordered
      .filter((faq) => before.find((old) => old.id === faq.id).display_order !== faq.display_order)
      .map(({ id, display_order }) => ({ id, display_order }))

    setFaqs(ordered)
    run('order', async () => {
      const res = await updateGlobalFaqOrders(changes)
      if (!res.success) {
        setFaqs(before)
        showToast(res.error || FAILED, 'error')
      }
    })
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
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-gold-bright">
              FAQ page, contact and products
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold">
              {faqs.length} {faqs.length === 1 ? 'question' : 'questions'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/faq"
              target="_blank"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-gold-bright hover:text-gold-bright"
            >
              <ExternalLink className="h-4 w-4" />
              View Page
            </Link>
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Add Question
            </button>
          </div>
        </div>
      </section>

      {/* New question */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          className="animate-fade-in rounded-3xl border-2 border-gold-bright bg-panel p-5 shadow-card sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold text-ink">New Question</h2>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              aria-label="Close"
              className="rounded-full p-2 text-muted hover:bg-cream-deep hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <FaqFields />
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setIsAdding(false)} className={SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={busy !== null} className={PRIMARY}>
              {busy === 'new' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add Question
            </button>
          </div>
        </form>
      )}

      {/* Search and categories */}
      {faqs.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-cream-line bg-panel p-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search questions"
              placeholder="Search questions..."
              className={`${INPUT} h-11 pl-11`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[['all', 'All'], ...FAQ_CATEGORIES].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
                className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                  category === key
                    ? 'border-gold-bright bg-gold text-ink'
                    : 'border-cream-line bg-white text-ink hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {filtering && (
            <p className="px-1 text-xs text-muted">
              Showing {shown.length}. Clear the search and choose All to change the order.
            </p>
          )}
        </div>
      )}

      {/* Questions */}
      {shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-cream-line bg-panel p-10 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-display text-lg font-extrabold text-ink">
            {faqs.length === 0 ? 'No questions yet' : 'No matching questions'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {faqs.length === 0
              ? 'Use Add Question to write your first one.'
              : 'Try another word or category.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((faq) => {
            const index = faqs.findIndex((item) => item.id === faq.id)
            const open = openId === faq.id
            return (
              <li
                key={faq.id}
                className={`overflow-hidden rounded-2xl border bg-panel transition-colors ${
                  open ? 'border-gold-bright shadow-card' : 'border-cream-line'
                }`}
              >
                <div className="flex items-start gap-3 p-3 sm:items-center sm:p-4">
                  {!filtering && (
                    <span className="flex shrink-0 flex-col">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0 || busy !== null}
                        aria-label="Move up"
                        className={ORDER_BUTTON}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === faqs.length - 1 || busy !== null}
                        aria-label="Move down"
                        className={ORDER_BUTTON}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </span>
                  )}
                  <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-sm font-extrabold text-ink">
                    Q{index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-display text-sm font-extrabold text-ink sm:text-base">
                      {faq.question}
                    </p>
                    {!open && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted">{faq.answer}</p>
                    )}
                    {categoryName(faq.category) && (
                      <span className="mt-1.5 inline-block rounded-full bg-cream-deep px-2.5 py-0.5 text-[11px] font-bold text-ink">
                        {categoryName(faq.category)}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : faq.id)}
                      aria-expanded={open}
                      aria-label={open ? 'Close editing' : 'Edit question'}
                      title={open ? 'Close' : 'Edit'}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white transition-colors hover:bg-gold hover:text-ink"
                    >
                      {open ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(faq)}
                      disabled={busy !== null}
                      aria-label="Delete question"
                      title="Delete"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-cream-line bg-white text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {open && (
                  <form
                    onSubmit={handleUpdate(faq.id)}
                    className="animate-fade-in border-t border-cream-line bg-cream p-4 sm:p-5"
                  >
                    <FaqFields faq={faq} />
                    <div className="mt-5 flex justify-end gap-3">
                      <button type="button" onClick={() => setOpenId(null)} className={SECONDARY}>
                        Cancel
                      </button>
                      <button type="submit" disabled={busy !== null} className={PRIMARY}>
                        {busy === faq.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Save
                      </button>
                    </div>
                  </form>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
