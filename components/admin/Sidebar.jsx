'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAdminSidebar } from '@/context/AdminSidebarContext'
import Logo from '@/components/Logo'
import { ADMIN_NAV, isCurrent } from '@/lib/adminNav'

// Which groups this browser has folded away.
const STORAGE_KEY = 'sinetero-admin-closed-groups'

export default function AdminSidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { mobileOpen, setMobileOpen } = useAdminSidebar()

  const [closed, setClosed] = useState([])

  useEffect(() => {
    setMounted(true)
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
      if (Array.isArray(saved)) setClosed(saved)
    } catch {
      // all groups stay open
    }
  }, [])

  const toggleGroup = (title) => {
    const next = closed.includes(title)
      ? closed.filter((name) => name !== title)
      : [...closed, title]
    setClosed(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // the choice just is not remembered
    }
  }

  // The phone drawer always shows the full menu.
  const compact = collapsed && !mobileOpen

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`${compact ? 'md:w-[76px]' : 'md:w-64'} ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } fixed md:static inset-y-0 left-0 z-50 w-64 bg-ink text-white flex flex-col shrink-0 transition-all duration-300 ease-in-out md:translate-x-0`}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between gap-2 px-4 border-b-2 border-gold shrink-0">
          <Link
            href="/admin"
            className={`flex min-w-0 items-center gap-2.5 ${compact ? 'mx-auto' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <Logo onDark markOnly className="h-9" />
            {!compact && (
              <span className="min-w-0 leading-none">
                <span className="block font-display text-lg font-extrabold tracking-tight">
                  SINETERO
                </span>
                <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.3em] text-gold-bright">
                  Admin Panel
                </span>
              </span>
            )}
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-white/60 hover:text-ink hover:bg-gold transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu */}
        <nav aria-label="Admin" className="sidebar-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {mounted &&
            ADMIN_NAV.map((group, index) => {
              // The group of the open page never hides it.
              const current = group.items.some((item) => isCurrent(item.href, pathname))
              const open = compact || !group.title || current || !closed.includes(group.title)

              return (
                <div
                  key={group.title || 'main'}
                  className={index > 0 ? 'mt-2 border-t border-white/10 pt-2' : ''}
                >
                  {group.title && !compact && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.title)}
                      disabled={current}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/50 transition-colors enabled:hover:text-gold-bright"
                    >
                      {group.title}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${open ? '' : '-rotate-90'}`}
                      />
                    </button>
                  )}
                  {open && (
                    <div className="mt-0.5 space-y-0.5">
                      {group.items.map(({ label, href, icon: Icon }) => {
                        const active = isCurrent(href, pathname)
                        return (
                          <Link
                            key={href}
                            href={href}
                            title={compact ? label : undefined}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                              compact ? 'justify-center px-0' : 'px-3'
                            } ${
                              active
                                ? 'bg-gold text-ink'
                                : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                            }`}
                          >
                            <Icon
                              className={`h-[18px] w-[18px] shrink-0 ${
                                active ? '' : 'text-gold-bright'
                              }`}
                            />
                            {!compact && <span className="truncate">{label}</span>}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
        </nav>

        {/* Collapse toggle (desktop only) */}
        <div className="hidden border-t border-white/10 p-3 md:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span className="text-xs font-bold">Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
