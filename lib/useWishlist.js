'use client'

import { useEffect, useState } from 'react'
import { useToast } from '@/context/ToastContext'

const IDS = 'sinetero_wishlist'
const PRODUCTS = 'sinetero_wishlist_products'
const CHANGED = 'sinetero-wishlist-change'

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}

// The same saved wishlist the shop page uses.
export function useWishlist(products) {
  const { showToast } = useToast()
  const [wishlist, setWishlist] = useState({})

  useEffect(() => {
    const load = () => setWishlist(read(IDS))
    load()
    window.addEventListener(CHANGED, load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener(CHANGED, load)
      window.removeEventListener('storage', load)
    }
  }, [])

  const toggle = (id) => {
    try {
      const ids = read(IDS)
      ids[id] = !ids[id]
      localStorage.setItem(IDS, JSON.stringify(ids))

      const product = products.find((p) => p.id === id)
      if (product) {
        const saved = read(PRODUCTS)
        if (ids[id]) saved[id] = product
        else delete saved[id]
        localStorage.setItem(PRODUCTS, JSON.stringify(saved))
      }

      setWishlist(ids)
      setTimeout(() => window.dispatchEvent(new Event(CHANGED)), 0)
      showToast(
        ids[id] ? 'Saved to wishlist!' : 'Removed from wishlist',
        ids[id] ? 'success' : 'info'
      )
    } catch (error) {
      console.error('Wishlist error:', error)
    }
  }

  return [wishlist, toggle]
}
