'use client'

import SectionEditor from '@/components/admin/SectionEditor'
import { updateHomePage } from '@/actions/admin/homeSections'
import { DEFAULT_HOME, PAGE_SECTIONS } from '@/lib/homeSections'

export default function HomeSectionsForm({ initialPage }) {
  return (
    <SectionEditor
      name="Home page"
      sections={PAGE_SECTIONS}
      defaults={DEFAULT_HOME}
      initialPage={initialPage}
      onSave={updateHomePage}
      viewHref="/"
      folder="sinetero/home"
    />
  )
}
