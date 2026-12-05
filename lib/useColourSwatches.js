'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i

// The colours saved on a product that really have a hex code.
export function savedColours(product) {
  try {
    const list = JSON.parse(product.color_name)
    if (Array.isArray(list)) {
      return list.filter((c) => c?.name && HEX.test(c.hex || ''))
    }
  } catch {
    // saved as a plain name
  }
  return HEX.test(product.color_hex || '')
    ? [{ name: String(product.color_name || ''), hex: product.color_hex }]
    : []
}

// Looks up the hex codes for the products in the cart and returns a function
// that gives the code for one product and colour name, if there is one.
export function useColourSwatches(items) {
  const ids = [...new Set(items.map((item) => item.id))].sort().join(',')
  const [colours, setColours] = useState({})

  useEffect(() => {
    if (!ids) return
    let active = true

    const load = async () => {
      const { data, error } = await createClient()
        .from('products')
        .select('id, color_name, color_hex')
        .in('id', ids.split(','))
      if (error) throw error
      if (active) {
        setColours(Object.fromEntries(data.map((p) => [p.id, savedColours(p)])))
      }
    }

    // Without the codes only the colour name is shown.
    load().catch((error) => console.error('Could not load product colours:', error))

    return () => {
      active = false
    }
  }, [ids])

  return (productId, name) =>
    colours[productId]?.find((c) => c.name.trim().toLowerCase() === name?.trim().toLowerCase())?.hex
}
