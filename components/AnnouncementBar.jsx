'use client'

import React, { useEffect, useState, useMemo } from 'react'
import { getAnnouncementBarConfig } from '@/actions/admin/announcements'
import { Truck, Zap, Flame, Sparkles, Tag, ShieldCheck, Megaphone, Star } from 'lucide-react'

const ICON_MAP = {
  truck: Truck,
  zap: Zap,
  flame: Flame,
  sparkles: Sparkles,
  tag: Tag,
  shield: ShieldCheck,
  megaphone: Megaphone,
  star: Star,
}

const THEME_STYLES = {
  cyan: {
    badgeBg: 'bg-[#2F66AD]',
    badgeText: 'text-[#0B1727]',
    iconColor: 'text-[#2F66AD]',
  },
  pink: {
    badgeBg: 'bg-[#FDB714]',
    badgeText: 'text-ink',
    iconColor: 'text-[#9A6400]',
  },
  orange: {
    badgeBg: 'bg-[#EE9209]',
    badgeText: 'text-[#0B1727]',
    iconColor: 'text-[#EE9209]',
  },
  'soft-pink': {
    badgeBg: 'bg-[#FFF0C7]',
    badgeText: 'text-[#9A6400]',
    iconColor: 'text-[#2F66AD]',
  },
  white: {
    badgeBg: 'bg-white',
    badgeText: 'text-[#0B1727]',
    iconColor: 'text-[#9A6400]',
  },
  'cyan-subtle': {
    badgeBg: 'bg-[#2F66AD]/20',
    badgeText: 'text-[#2F66AD]',
    iconColor: 'text-[#2F66AD]',
  },
}

export default function AnnouncementBar() {
  const [config, setConfig] = useState({
    is_enabled: false,
    items: [],
  })
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    getAnnouncementBarConfig()
      .then((cfg) => {
        if (cfg) setConfig(cfg)
        setLoaded(true)
      })
      .catch((error) => {
        console.error('Failed to load announcements:', error)
        setLoaded(true)
      })
  }, [])

  const activeItems = useMemo(() => {
    if (!config.is_enabled) return []
    const general = (config.items || []).filter(
      (item) => item.id !== 'code' && item.is_active && item.text?.trim()
    )

    const list = [...general]

    // If coupon spotlight is enabled, insert it into marquee ticker
    const couponItem = config.coupon_item
    if (couponItem && couponItem.is_enabled !== false && couponItem.text?.trim()) {
      const couponTickerItem = {
        id: 'coupon-spotlight',
        badge: couponItem.badge || 'CODE: SINETERO10',
        badge_theme: couponItem.badge_theme || 'white',
        icon: couponItem.icon || 'tag',
        text: couponItem.text,
        is_active: true,
      }
      const insertIdx = Math.min(2, list.length)
      list.splice(insertIdx, 0, couponTickerItem)
    }

    return list
  }, [config])

  useEffect(() => {
    if (!loaded) return
    const isVisible = Boolean(config.is_enabled && activeItems.length > 0)
    window.dispatchEvent(
      new CustomEvent('sinetero-announcement-visibility', {
        detail: { visible: isVisible },
      })
    )
  }, [config.is_enabled, activeItems.length, loaded])

  if (!config.is_enabled || activeItems.length === 0) {
    return null
  }

  const renderItems = activeItems

  return (
    <div
      className="fixed top-0 inset-x-0 z-[100000] bg-[#0B1727] border-b border-white/10 h-8 md:h-9 overflow-hidden select-none flex items-center group shadow-md"
      role="region"
      aria-label="Store Announcements"
    >
      {/* Smooth gradient fade masks on left and right for seamless look */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-16 bg-gradient-to-r from-[#0B1727] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-16 bg-gradient-to-l from-[#0B1727] to-transparent z-10" />

      {/* Marquee ticker container: slides right-to-left automatically & infinitely */}
      <div
        className="flex w-max animate-marquee group-hover:[animation-play-state:paused] items-center"
        style={{ animationDuration: '55s' }}
      >
        {/* Set 1 */}
        <div className="flex items-center shrink-0">
          {renderItems.map((item, idx) => {
            const Icon = ICON_MAP[item.icon || 'sparkles'] || Sparkles
            const theme = THEME_STYLES[item.badge_theme || 'cyan'] || THEME_STYLES.cyan
            const isEven = idx % 2 === 0

            return (
              <div key={`set1-${item.id}-${idx}`} className="flex items-center">
                <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4">
                  {/* Badge */}
                  {item.badge && (
                    <span
                      className={`text-[8.5px] sm:text-[9.5px] font-black uppercase px-1.5 sm:px-2 py-[5px] rounded-[2px] tracking-[0.09em] leading-none shadow-sm ${theme.badgeBg} ${theme.badgeText}`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {/* Icon */}
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${theme.iconColor} stroke-[2.2]`} />

                  {/* Message */}
                  <span className="font-body font-bold text-[10px] sm:text-[11px] md:text-[11.5px] text-[#F7F7F5] tracking-[0.08em] sm:tracking-[0.12em] uppercase whitespace-nowrap">
                    {item.text}
                  </span>
                </div>

                {/* Divider Icon between announcements */}
                <span
                  className={`mx-2 h-1.5 w-1.5 shrink-0 rounded-full sm:mx-3 ${
                    isEven ? 'bg-[#2F66AD]' : 'bg-gold'
                  }`}
                  aria-hidden="true"
                />
              </div>
            )
          })}
        </div>

        {/* Set 2 (Identical duplicate for seamless continuous infinite loop) */}
        <div className="flex items-center shrink-0" aria-hidden="true">
          {renderItems.map((item, idx) => {
            const Icon = ICON_MAP[item.icon || 'sparkles'] || Sparkles
            const theme = THEME_STYLES[item.badge_theme || 'cyan'] || THEME_STYLES.cyan
            const isEven = idx % 2 === 0

            return (
              <div key={`set2-${item.id}-${idx}`} className="flex items-center">
                <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4">
                  {/* Badge */}
                  {item.badge && (
                    <span
                      className={`text-[8.5px] sm:text-[9.5px] font-black uppercase px-1.5 sm:px-2 py-[5px] rounded-[2px] tracking-[0.09em] leading-none shadow-sm ${theme.badgeBg} ${theme.badgeText}`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {/* Icon */}
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${theme.iconColor} stroke-[2.2]`} />

                  {/* Message */}
                  <span className="font-body font-bold text-[10px] sm:text-[11px] md:text-[11.5px] text-[#F7F7F5] tracking-[0.08em] sm:tracking-[0.12em] uppercase whitespace-nowrap">
                    {item.text}
                  </span>
                </div>

                {/* Divider Icon */}
                <span
                  className={`mx-2 h-1.5 w-1.5 shrink-0 rounded-full sm:mx-3 ${
                    isEven ? 'bg-[#2F66AD]' : 'bg-gold'
                  }`}
                  aria-hidden="true"
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
