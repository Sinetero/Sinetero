'use server'

import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

import { DEFAULT_HERO_TEXT as DEFAULT_HERO_LEFT_TEXT } from '@/lib/homeContent'

function isMissingPositionColumnError(error) {
  const message = `${error?.message || ''} ${error?.details || ''}`.toLowerCase()

  return (
    error?.code === 'PGRST204' && message.includes('position') && message.includes('hero_slides')
  )
}

export async function getHeroSlides() {
  try {
    const supabase = await createClient()

    const { data } = await supabase
      .from('hero_slides')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })

    return data || []
  } catch (e) {
    console.error('getHeroSlides error:', e)
    return []
  }
}

function parseHeroLeftText(settings) {
  const source = settings?.announcements?.hero_left_text || {}

  return {
    eyebrow: source.eyebrow || DEFAULT_HERO_LEFT_TEXT.eyebrow,
    headline_top: source.headline_top || DEFAULT_HERO_LEFT_TEXT.headline_top,
    headline_accent: source.headline_accent || DEFAULT_HERO_LEFT_TEXT.headline_accent,
    subtitle: source.subtitle || DEFAULT_HERO_LEFT_TEXT.subtitle,
    button_text: source.button_text || DEFAULT_HERO_LEFT_TEXT.button_text,
    button_link: source.button_link || DEFAULT_HERO_LEFT_TEXT.button_link,
    secondary_button_text:
      source.secondary_button_text || DEFAULT_HERO_LEFT_TEXT.secondary_button_text,
    secondary_button_link:
      source.secondary_button_link || DEFAULT_HERO_LEFT_TEXT.secondary_button_link,
  }
}

export async function getHeroLeftText() {
  try {
    const supabase = await createClient()

    // 1. Try querying dedicated 'hero_section' table
    const { data: heroData, error: heroError } = await supabase
      .from('hero_section')
      .select('*')
      .eq('id', 'main')
      .maybeSingle()

    if (!heroError && heroData) {
      return {
        eyebrow: heroData.eyebrow || DEFAULT_HERO_LEFT_TEXT.eyebrow,
        headline_top: heroData.headline_top || DEFAULT_HERO_LEFT_TEXT.headline_top,
        headline_accent: heroData.headline_accent || DEFAULT_HERO_LEFT_TEXT.headline_accent,
        subtitle: heroData.subtitle || DEFAULT_HERO_LEFT_TEXT.subtitle,
        button_text: heroData.button_text || DEFAULT_HERO_LEFT_TEXT.button_text,
        button_link: heroData.button_link || DEFAULT_HERO_LEFT_TEXT.button_link,
        secondary_button_text:
          heroData.secondary_button_text || DEFAULT_HERO_LEFT_TEXT.secondary_button_text,
        secondary_button_link:
          heroData.secondary_button_link || DEFAULT_HERO_LEFT_TEXT.secondary_button_link,
      }
    }

    // 2. Fallback to settings table
    const { data: settings } = await supabase
      .from('settings')
      .select('announcements')
      .eq('id', 'site_settings')
      .maybeSingle()

    return parseHeroLeftText(settings)
  } catch (e) {
    console.error('getHeroLeftText error:', e)
    return parseHeroLeftText(null)
  }
}

export async function updateHeroLeftText(fields) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const heroRecord = {
    id: 'main',
    eyebrow: fields.eyebrow?.trim() || DEFAULT_HERO_LEFT_TEXT.eyebrow,
    headline_top: fields.headline_top?.trim() || DEFAULT_HERO_LEFT_TEXT.headline_top,
    headline_accent: fields.headline_accent?.trim() || DEFAULT_HERO_LEFT_TEXT.headline_accent,
    subtitle: fields.subtitle?.trim() || DEFAULT_HERO_LEFT_TEXT.subtitle,
    button_text: fields.button_text?.trim() || DEFAULT_HERO_LEFT_TEXT.button_text,
    button_link: fields.button_link?.trim() || DEFAULT_HERO_LEFT_TEXT.button_link,
    secondary_button_text:
      fields.secondary_button_text?.trim() || DEFAULT_HERO_LEFT_TEXT.secondary_button_text,
    secondary_button_link:
      fields.secondary_button_link?.trim() || DEFAULT_HERO_LEFT_TEXT.secondary_button_link,
    is_active: true,
    updated_at: new Date().toISOString(),
  }

  // 1. Save directly into dedicated 'hero_section' table
  const { error: heroTableError } = await supabase
    .from('hero_section')
    .upsert(heroRecord, { onConflict: 'id' })

  if (heroTableError) {
    console.warn('hero_section table upsert info:', heroTableError.message)
  }

  // 2. Also keep settings.announcements.hero_left_text in sync for backward compatibility
  try {
    const { data: settings } = await supabase
      .from('settings')
      .select('announcements')
      .eq('id', 'site_settings')
      .maybeSingle()

    const existingAnnouncements = settings?.announcements
    const announcements =
      existingAnnouncements && !Array.isArray(existingAnnouncements)
        ? existingAnnouncements
        : { items: existingAnnouncements || [] }

    await supabase.from('settings').upsert(
      {
        id: 'site_settings',
        announcements: {
          ...announcements,
          hero_left_text: {
            eyebrow: heroRecord.eyebrow,
            headline_top: heroRecord.headline_top,
            headline_accent: heroRecord.headline_accent,
            subtitle: heroRecord.subtitle,
            button_text: heroRecord.button_text,
            button_link: heroRecord.button_link,
            secondary_button_text: heroRecord.secondary_button_text,
            secondary_button_link: heroRecord.secondary_button_link,
          },
        },
      },
      { onConflict: 'id' }
    )
  } catch (syncErr) {
    console.warn('Sync to settings notice:', syncErr)
  }

  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

async function getHeroSlideCount(supabase, position) {
  const positionCountResult = await supabase
    .from('hero_slides')
    .select('id', { count: 'exact', head: true })
    .eq('position', position)

  if (!positionCountResult.error) {
    return {
      count: positionCountResult.count || 0,
      hasPositionColumn: true,
      error: null,
    }
  }

  if (!isMissingPositionColumnError(positionCountResult.error)) {
    return {
      count: 0,
      hasPositionColumn: true,
      error: positionCountResult.error,
    }
  }

  const totalCountResult = await supabase
    .from('hero_slides')
    .select('id', { count: 'exact', head: true })

  return {
    count: totalCountResult.count || 0,
    hasPositionColumn: false,
    error: totalCountResult.error,
  }
}

export async function createHeroSlide(imageUrl, position = 'right', meta) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const {
    count,
    hasPositionColumn,
    error: countError,
  } = await getHeroSlideCount(supabase, position)

  if (countError) return { success: false, error: countError.message }

  if (count && count >= 8) {
    const limitScope = hasPositionColumn ? `the ${position} side` : 'hero section'
    return { success: false, error: `Maximum 8 slides allowed for ${limitScope}.` }
  }

  if (!hasPositionColumn && position === 'left') {
    return {
      success: false,
      error:
        'The left hero area requires the hero_slides.position database migration. Right area slides can still be managed.',
    }
  }

  const slide = {
    id: crypto.randomUUID(),
    image_url: imageUrl,
    title: meta?.title || 'SINETERO hero',
    subtitle: meta?.subtitle || 'Style',
    button_text: meta?.button_text || 'Shop Now',
    button_link: meta?.button_link || '/shop',
    is_active: true,
    display_order: count || 0,
    ...(hasPositionColumn ? { position } : {}),
  }

  const { error } = await supabase.from('hero_slides').insert([slide])

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

export async function deleteHeroSlide(id) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const { error } = await supabase.from('hero_slides').delete().eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

export async function updateHeroSlide(id, fields) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  if (fields.image_url !== undefined && !fields.image_url.trim()) {
    return { success: false, error: 'Slide image cannot be empty.' }
  }

  const { error } = await supabase.from('hero_slides').update(fields).eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

export async function toggleHeroSlideStatus(id, isActive) {
  const admin = await requireAdmin()
  if (admin.ok === false) return { success: false, error: admin.error }
  const supabase = admin.adminClient

  const { error } = await supabase.from('hero_slides').update({ is_active: isActive }).eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}
