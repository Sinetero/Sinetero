'use client'

import { createContext, useContext } from 'react'
import { readContact } from '@/lib/storeContact'

const SiteContext = createContext(readContact(null))

// The root layout reads the contact details and hands them to every component.
export function SiteProvider({ site, children }) {
  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
}

export const useSite = () => useContext(SiteContext)
