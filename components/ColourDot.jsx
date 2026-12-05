'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { savedColours } from '@/lib/useColourSwatches'

// Colours are loaded once per product, and all dots that appear together are
// fetched in a single query.
const cache = new Map()
let waiting = new Map()

async function flush() {
  const batch = waiting
  waiting = new Map()
  try {
    const { data, error } = await createClient()
      .from('products')
      .select('id, color_name, color_hex')
      .in('id', [...batch.keys()])
    if (error) throw error
    const found = new Map(data.map((p) => [p.id, savedColours(p)]))
    batch.forEach((resolve, id) => resolve(found.get(id) || []))
  } catch (error) {
    console.error('Could not load product colours:', error)
    batch.forEach((resolve, id) => {
      cache.delete(id)
      resolve([])
    })
  }
}

function coloursOf(productId) {
  if (!cache.has(productId)) {
    cache.set(
      productId,
      new Promise((resolve) => {
        if (!waiting.size) setTimeout(flush, 0)
        waiting.set(productId, resolve)
      })
    )
  }
  return cache.get(productId)
}

// Variant names look like "Red - XL", "XL / Red" or just "Red".
function findHex(colours, variantName) {
  const full = String(variantName || '')
  const parts = [full, ...full.split(/\s+[-/•]\s+|[()]/)].map((p) => p.trim().toLowerCase())
  return colours.find((c) => parts.includes(String(c.name).trim().toLowerCase()))?.hex
}

// A small circle in the item's colour. Shows nothing when no hex code is saved.
export default function ColourDot({ productId, variant, className = '' }) {
  const [colours, setColours] = useState([])

  useEffect(() => {
    if (!productId) return
    let active = true
    coloursOf(productId).then((list) => {
      if (active) setColours(list)
    })
    return () => {
      active = false
    }
  }, [productId])

  const hex = findHex(colours, variant)
  if (!hex) return null

  return (
    <span
      aria-hidden="true"
      className={`mr-1.5 inline-block h-3 w-3 shrink-0 rounded-full border border-black/20 align-middle ${className}`}
      // The last two keep the colour when the page is printed.
      style={{ backgroundColor: hex, printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    />
  )
}
