'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  ChevronDown,
  Heart,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react'
import Logo from '@/components/Logo'
import SmartImage from '@/components/SmartImage'
import AnnouncementBar from './AnnouncementBar'
import CartDrawer from './CartDrawer'
import { useCart } from '@/context/CartContext'
import { createClient } from '@/lib/supabase/client'
import { getShippingSettings } from '@/actions/admin/shipping'
import { getCurrentUserForClient, logoutForClient } from '@/actions/auth'
import { navLinks } from '@/lib/data'

const DEFAULT_CATEGORIES = [
  ['Hoodies', 'hoodies'],
  ['Sweatshirts', 'sweatshirts'],
  ['Jackets', 'jackets'],
  ['T-Shirts', 't-shirts'],
  ['Caps', 'caps'],
  ['Accessories', 'accessories'],
].map(([label, slug]) => ({ label, href: `/shop?category=${slug}` }))

const ICON_BUTTON =
  'relative h-9 w-9 shrink-0 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/[0.07] text-white transition-all hover:-translate-y-0.5 hover:bg-gold hover:text-ink'

const MENU_ITEM =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink transition-colors hover:bg-[#FFF0C7]'

// Icons of the phone menu, by link address.
const NAV_ICONS = { '/': Home, '/shop': ShoppingBag, '/about': Info, '/contact': Mail }

// Reads which section the shop page shows. It needs its own Suspense boundary.
function SectionWatcher({ onChange }) {
  const section = useSearchParams().get('for') || ''
  useEffect(() => onChange(section), [section, onChange])
  return null
}

const MENU_TILE =
  'flex flex-col items-center gap-1.5 rounded-xl bg-white/[0.07] py-2.5 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink'

// Stops a menu staying open (through focus) after one of its links is clicked.
const release = (event) => event.currentTarget.blur()

export default function Header() {
  const router = useRouter()
  const pathname = usePathname()
  const { cartCount, isCartOpen, openCart, closeCart, isCartBumping } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [announcement, setAnnouncement] = useState(false)
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES)
  const [wishlistCount, setWishlistCount] = useState(0)
  const [shipping, setShipping] = useState(null)
  const [user, setUser] = useState(null)
  const [section, setSection] = useState('')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data } = await createClient()
          .from('categories')
          .select('name, slug, id, is_active, image_url')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
        if (data?.length) {
          setCategories(
            data.map((c) => ({
              label: c.name,
              href: `/shop?category=${c.slug || c.id}`,
              image: c.image_url,
            }))
          )
        }
      } catch {
        // keep the defaults
      }
    }
    loadCategories()
    getShippingSettings()
      .then(setShipping)
      .catch((err) => console.error('Error loading shipping settings:', err))
  }, [])

  useEffect(() => {
    const loadUser = () =>
      getCurrentUserForClient()
        .then((result) => setUser(result.user))
        .catch(() => setUser(null))
    loadUser()
    window.addEventListener('sinetero-login-status-change', loadUser)
    return () => window.removeEventListener('sinetero-login-status-change', loadUser)
  }, [])

  useEffect(() => {
    const update = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('sinetero_wishlist') || '{}')
        setWishlistCount(Object.values(saved).filter(Boolean).length)
      } catch {
        setWishlistCount(0)
      }
    }
    update()
    window.addEventListener('sinetero-wishlist-change', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('sinetero-wishlist-change', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  useEffect(() => {
    const onAnnouncement = (e) => setAnnouncement(Boolean(e.detail?.visible))
    window.addEventListener('sinetero-announcement-visibility', onAnnouncement)
    return () => window.removeEventListener('sinetero-announcement-visibility', onAnnouncement)
  }, [])

  // Pages read this variable to leave room for the announcement bar.
  useEffect(() => {
    document.documentElement.style.setProperty('--announcement-h', announcement ? '2.25rem' : '0px')
  }, [announcement])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen, searchOpen])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const search = (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setSearchOpen(false)
    router.push(`/shop?search=${encodeURIComponent(query.trim())}`)
  }

  const logout = async () => {
    try {
      await logoutForClient()
    } catch (err) {
      console.error('Logout error:', err)
    }
    localStorage.removeItem('sinetero-customer-profile')
    window.location.href = '/login'
  }

  const isActive = (link) => {
    if (link.href === '/') return pathname === '/'
    const inShopSection = pathname === '/shop' && Boolean(section)
    if (link.section) return inShopSection && section === link.section
    if (link.href === '/shop' && inShopSection) return false
    return pathname === link.href || pathname.startsWith(`${link.href}/`)
  }

  return (
    <>
      <Suspense fallback={null}>
        <SectionWatcher onChange={setSection} />
      </Suspense>
      <AnnouncementBar />
      <header
        className={`fixed inset-x-0 top-[var(--announcement-h,0px)] z-[9990] transition-all duration-300 ${
          scrolled
            ? 'bg-ink/95 shadow-[0_14px_34px_-14px_rgba(11,23,39,0.75)] backdrop-blur-md'
            : 'bg-ink'
        }`}
      >
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-gold" />
        <div className="relative mx-auto flex h-[66px] max-w-wrap items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-3 lg:gap-4 md:h-[76px] md:px-10 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-6 xl:px-16 2xl:px-28">
          <button
            type="button"
            className={`${ICON_BUTTON} flex lg:hidden`}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link
            href="/"
            aria-label="SINETERO home"
            className="group/brand mr-auto flex items-center gap-1.5 sm:gap-2 md:gap-3 lg:mr-0 lg:justify-self-start"
          >
            <Logo
              onDark
              markOnly
              priority
              className="h-8 transition-transform duration-300 group-hover/brand:-rotate-6 sm:h-9 md:h-11"
            />
            <span className="font-display text-[17px] font-extrabold leading-none tracking-tight text-white sm:text-lg md:text-2xl">
              SINETERO
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] p-1.5 lg:flex"
            aria-label="Main"
          >
            {navLinks.map((link) => {
              const active = isActive(link)
              return (
                <div key={link.label} className="group relative">
                  <Link
                    href={link.href}
                    prefetch={false}
                    onClick={release}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-2 text-sm font-bold transition-colors xl:px-3.5 ${
                      active
                        ? 'bg-gold text-ink shadow-gold'
                        : 'text-white/85 hover:bg-white/10 hover:text-white group-hover:bg-white/10'
                    }`}
                  >
                    {link.label}
                    {link.menu && (
                      <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
                    )}
                  </Link>

                  {link.menu === 'categories' && (
                    <Dropdown className="left-1/2 w-[340px] -translate-x-1/2 pt-[22px]">
                      <p className="px-2 pb-2 pt-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-gold">
                        Shop by category
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {categories.map((item) => (
                          <Link
                            key={item.label}
                            href={item.href}
                            prefetch={false}
                            onClick={release}
                            className="group/item flex flex-col items-center rounded-xl p-1.5 transition-colors hover:bg-[#FFF0C7]"
                          >
                            <CategoryPicture
                              item={item}
                              sizes="80px"
                              className="h-20 w-20 rounded-lg"
                            />
                            <span className="block pt-1.5 text-center text-xs font-bold text-ink">
                              {item.label}
                            </span>
                          </Link>
                        ))}
                      </div>
                      <Link
                        href="/shop"
                        prefetch={false}
                        onClick={release}
                        className="group/all mt-2 flex items-center justify-center gap-2 rounded-xl bg-ink py-2.5 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                      >
                        View all products
                      </Link>
                    </Dropdown>
                  )}

                </div>
              )
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2.5 lg:justify-self-end">
            <button
              type="button"
              className={`${ICON_BUTTON} flex`}
              aria-label="Search products"
              title="Search products"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              href="/wishlist"
              prefetch={false}
              className={`${ICON_BUTTON} hidden min-[340px]:flex`}
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && <Badge>{wishlistCount}</Badge>}
            </Link>

            <div className="group relative hidden sm:block">
              {user ? (
                <Link
                  href="/profile"
                  prefetch={false}
                  onClick={release}
                  aria-label="My account"
                  className="relative flex h-10 items-center gap-2.5 rounded-full bg-white/[0.07] p-1 text-white transition-colors hover:bg-white/15 md:h-11 2xl:pr-4"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold font-display text-sm font-extrabold uppercase text-ink md:h-9 md:w-9">
                    {(user.full_name || user.email || 'S').trim().charAt(0)}
                  </span>
                  <span className="hidden max-w-[96px] truncate text-sm font-bold 2xl:block">
                    {(user.full_name || 'Account').trim().split(' ')[0]}
                  </span>
                  <span className="absolute bottom-0.5 left-7 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-ink md:left-8" />
                </Link>
              ) : (
                <Link
                  href="/login"
                  prefetch={false}
                  onClick={release}
                  aria-label="Login or register"
                  className={`${ICON_BUTTON} flex xl:w-auto xl:gap-2 xl:px-4`}
                >
                  <User className="h-5 w-5" />
                  <span className="hidden text-sm font-bold xl:block">Login</span>
                </Link>
              )}
              {user && (
                <Dropdown className="right-0 w-56 pt-[20px]">
                  <Link href="/profile" prefetch={false} onClick={release} className={MENU_ITEM}>
                    <User className="h-4 w-4 text-gold" />
                    My Profile
                  </Link>
                  <Link href="/profile?tab=orders" prefetch={false} onClick={release} className={MENU_ITEM}>
                    <Package className="h-4 w-4 text-gold" />
                    My Orders
                  </Link>
                  {user.role === 'admin' && (
                    <Link href="/admin" prefetch={false} onClick={release} className={MENU_ITEM}>
                      <LayoutDashboard className="h-4 w-4 text-gold" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className={`${MENU_ITEM} mt-1 border-t border-border`}
                  >
                    <LogOut className="h-4 w-4 text-gold" />
                    Logout
                  </button>
                </Dropdown>
              )}
            </div>

            <button
              type="button"
              data-cart-target="true"
              onClick={openCart}
              aria-label={`Shopping bag, ${cartCount} items`}
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-ink transition-transform hover:scale-105 sm:ml-1 sm:h-10 sm:w-10 md:h-11 md:w-11 ${
                isCartBumping ? 'animate-cart-impact' : ''
              }`}
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <Badge className="-right-1 -top-1 bg-white text-ink ring-2 ring-ink">
                  {cartCount}
                </Badge>
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="fixed inset-0 z-[99999] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          {/* Tapping outside closes the menu */}
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm"
          />

          <aside className="animate-menu-in relative flex h-full w-[min(86vw,360px)] flex-col bg-ink text-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b-2 border-gold px-4 py-3">
              <Link
                href="/"
                aria-label="SINETERO home"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2"
              >
                <Logo onDark markOnly className="h-9" />
                <span className="font-display text-lg font-extrabold tracking-tight">SINETERO</span>
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                autoFocus
                onClick={() => setMenuOpen(false)}
                className={`${ICON_BUTTON} flex`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setSearchOpen(true)
                }}
                className="flex w-full items-center gap-3 rounded-full bg-white/10 px-4 py-3 text-sm text-white/70"
              >
                <Search className="h-4 w-4" /> Search products
              </button>

              <nav aria-label="Mobile" className="mt-3 space-y-1">
                {navLinks.filter((link) => !link.section).map((link) => {
                  const active = isActive(link)
                  const Icon = NAV_ICONS[link.href] || ShoppingBag
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      prefetch={false}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-display text-base font-bold ${
                        active ? 'bg-gold text-ink' : 'text-white hover:bg-white/[0.07]'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? '' : 'text-gold-bright'}`} />
                      {link.label}
                    </Link>
                  )
                })}
              </nav>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {navLinks
                  .filter((link) => link.section)
                  .map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      prefetch={false}
                      onClick={() => setMenuOpen(false)}
                      aria-current={isActive(link) ? 'page' : undefined}
                      className={`${MENU_TILE} ${isActive(link) ? '!bg-gold !text-ink' : ''}`}
                    >
                      {link.label}
                    </Link>
                  ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">
                  Categories
                </p>
                <Link
                  href="/shop"
                  prefetch={false}
                  onClick={() => setMenuOpen(false)}
                  className="text-xs font-bold text-gold-bright"
                >
                  View All
                </Link>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {categories.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    prefetch={false}
                    onClick={() => setMenuOpen(false)}
                    className="min-w-0 text-center"
                  >
                    <CategoryPicture
                      item={item}
                      sizes="110px"
                      className="aspect-square w-full rounded-xl"
                    />
                    <span className="mt-1 block truncate text-[11px] font-bold">{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Account actions stay in view at the bottom */}
            <div className="border-t border-white/10 bg-white/[0.03] px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
              {user ? (
                <>
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold font-display font-extrabold uppercase text-ink">
                      {(user.full_name || user.email || 'S').trim().charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">
                      {(user.full_name || '').trim().split(' ')[0] || 'My Account'}
                    </span>
                    <button
                      type="button"
                      onClick={logout}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3 py-2 text-xs font-bold text-white/85"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Link href="/profile" onClick={() => setMenuOpen(false)} className={MENU_TILE}>
                      <User className="h-5 w-5" />
                      Account
                    </Link>
                    <Link
                      href="/profile?tab=orders"
                      onClick={() => setMenuOpen(false)}
                      className={MENU_TILE}
                    >
                      <Package className="h-5 w-5" />
                      My Orders
                    </Link>
                    <Link href="/wishlist" onClick={() => setMenuOpen(false)} className={MENU_TILE}>
                      <Heart className="h-5 w-5" />
                      Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                    </Link>
                  </div>
                  {user.role === 'admin' && (
                    <Link
                      href="/admin"
                      className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-gold py-2.5 text-xs font-bold text-ink"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Admin Dashboard
                    </Link>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full bg-gold py-3 text-center text-sm font-bold text-ink"
                  >
                    Login / Register
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full border border-white/30 py-3 text-center text-sm font-bold text-white"
                  >
                    Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {searchOpen && (
        <div
          className="fixed inset-0 z-[100001] flex animate-fade-in items-start justify-center overflow-y-auto bg-ink/75 px-4 py-14 backdrop-blur-sm sm:py-24"
          onClick={() => setSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-ink px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-gold-bright">
                    Search SINETERO
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    What are you looking for?
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-gold hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={search}
                className="mt-5 flex items-center gap-2 rounded-full bg-white p-1.5 ring-gold-bright focus-within:ring-4"
              >
                <Search className="ml-3 h-5 w-5 shrink-0 text-muted" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  maxLength={80}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search hoodies, jackets, caps..."
                  aria-label="Search products"
                  className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none sm:text-base"
                />
                <button
                  type="submit"
                  className="flex h-11 shrink-0 items-center rounded-full bg-gold px-4 text-sm font-bold text-ink transition-colors hover:bg-gold-light sm:px-6"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="px-5 py-5 sm:px-8 sm:py-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">
                Browse categories
              </p>
              <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
                {categories.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    prefetch={false}
                    onClick={() => setSearchOpen(false)}
                    className="group/item text-center"
                  >
                    <CategoryPicture
                      item={item}
                      sizes="110px"
                      className="aspect-square w-full rounded-2xl ring-2 ring-transparent transition-shadow group-hover/item:ring-gold-bright"
                    />
                    <span className="mt-2 block text-xs font-bold text-ink">{item.label}</span>
                  </Link>
                ))}
              </div>
              <div className="mt-5 flex justify-center">
                <Link
                  href="/shop"
                  prefetch={false}
                  onClick={() => setSearchOpen(false)}
                  className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                >
                  View all products
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <CartDrawer isOpen={isCartOpen} onClose={closeCart} shipping={shipping} />
    </>
  )
}

// A panel that opens under its parent `group` on hover or keyboard focus. The top
// padding in `className` bridges the gap so the pointer can travel into it.
function Dropdown({ className, children }) {
  return (
    <div
      className={`invisible absolute top-full z-10 translate-y-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 ${className}`}
    >
      <div className="rounded-2xl border border-border bg-white p-2 shadow-card">{children}</div>
    </div>
  )
}

function CategoryPicture({ item, sizes, className }) {
  return (
    <span className={`relative flex overflow-hidden bg-cream-deep ${className}`}>
      {item.image ? (
        <SmartImage
          src={item.image}
          alt=""
          sizes={sizes}
          className="object-top transition-transform duration-500 group-hover/item:scale-110"
        />
      ) : (
        <span className="m-auto font-display text-2xl font-extrabold text-gold">
          {item.label.charAt(0)}
        </span>
      )}
    </span>
  )
}

function Badge({ children, className = '-right-1 -top-1 bg-gold text-ink ring-2 ring-ink' }) {
  return (
    <span
      className={`absolute flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold ${className}`}
    >
      {children}
    </span>
  )
}
