'use client'

import SectionEditor from '@/components/admin/SectionEditor'
import { updateAboutPage } from '@/actions/admin/aboutSection'
import { ABOUT_SECTIONS, DEFAULT_ABOUT } from '@/lib/aboutSection'

export function AboutSectionForm({ initialPage }) {
  return (
    <SectionEditor
      name="About page"
      sections={ABOUT_SECTIONS}
      defaults={DEFAULT_ABOUT}
      initialPage={initialPage}
      onSave={updateAboutPage}
      viewHref="/about"
      folder="sinetero/about"
    />
  )
}
