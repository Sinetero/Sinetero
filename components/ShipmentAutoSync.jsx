'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

// Pulls the latest Shiprocket status when an order list opens and reloads the
// list if anything changed. Silent: on failure the saved status stays.
export default function ShipmentAutoSync({ scope = 'mine' }) {
  const router = useRouter()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    fetch('/api/orders/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope }),
    })
      .then((response) => response.json())
      .then((result) => {
        if (result.success && result.changed) router.refresh()
      })
      .catch(() => {})
  }, [router, scope])

  return null
}
