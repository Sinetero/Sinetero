'use client'

import React, { createContext, useContext, useState, useCallback } from 'react'
import { AlertTriangle, Check, Info, X } from 'lucide-react'

const ToastContext = createContext(undefined)

let nextId = 1

// Errors stay a little longer, so there is time to read them.
const STYLES = {
  success: { Icon: Check, tile: 'bg-gold text-ink', bar: 'bg-gold', duration: 3200 },
  error: { Icon: AlertTriangle, tile: 'bg-rose-500 text-white', bar: 'bg-rose-500', duration: 5000 },
  info: { Icon: Info, tile: 'bg-white/10 text-gold-bright', bar: 'bg-white/60', duration: 3200 },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = nextId++
      const kind = STYLES[type] ? type : 'info'
      // Keep max 3 toasts visible at once to avoid screen clutter
      setToasts((prev) => [...prev.slice(-2), { id, message, type: kind }])
      setTimeout(() => dismissToast(id), STYLES[kind].duration)
    },
    [dismissToast]
  )

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Sits just below the navbar: centred on phones, on the right from tablets up */}
      <div
        style={{ zIndex: 9999999 }}
        className="pointer-events-none fixed inset-x-0 top-[calc(74px+var(--announcement-h,0px))] flex flex-col items-center gap-2.5 px-3 sm:inset-x-auto sm:right-5 sm:items-end sm:px-0 md:top-[calc(88px+var(--announcement-h,0px))]"
      >
        {toasts.map((toast) => {
          const { Icon, tile, bar, duration } = STYLES[toast.type]
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto relative flex w-full max-w-sm animate-toast-enter items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-ink p-3 pb-4 text-white shadow-[0_18px_40px_-14px_rgba(11,23,39,0.65)] sm:w-[360px]"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tile}`}
              >
                <Icon className="h-5 w-5" strokeWidth={2.6} />
              </span>

              <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 h-1 animate-toast-timer ${bar}`}
                style={{ animationDuration: `${duration}ms` }}
              />
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
