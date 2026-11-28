'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { HOME_TABS } from '@/lib/adminNav'

// Everything on the home page is edited from one place: these tabs sit above
// each of its screens.
export default function HomeTabs() {
  const pathname = usePathname()
  if (!HOME_TABS.some((tab) => pathname.startsWith(tab.href))) return null

  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-2">
      <nav aria-label="Home page" className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
        {HOME_TABS.map(({ label, href, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              aria-current={active ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-colors ${
                active
                  ? 'border-gold-bright bg-gold text-ink'
                  : 'border-gray-200 bg-white text-ink hover:border-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          )
        })}
      </nav>
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View home page"
        title="View home page"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white transition-colors hover:bg-gold hover:text-ink"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  )
}
