'use client'

import { usePathname } from 'next/navigation'
import { ADMIN_NAV, isCurrent } from '@/lib/adminNav'

// The name of the section being viewed.
export default function PageTitle() {
  const pathname = usePathname()
  const current = ADMIN_NAV.flatMap((group) => group.items).find((item) =>
    isCurrent(item.href, pathname)
  )

  return (
    <h2 className="truncate font-display text-base font-extrabold text-ink sm:text-xl">
      {current?.label || 'Dashboard'}
    </h2>
  )
}
