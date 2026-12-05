'use client'

import React, { useEffect, useState, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  User,
  Package,
  Truck,
  Heart,
  MapPin,
  Settings,
  LogOut,
  ShoppingBag,
  CheckCircle2,
  Check,
  ChevronRight,
  Lock,
  Plus,
  X,
  Trash2,
  Edit3,
  RefreshCw,
  Phone,
  Mail,
  Sparkles,
  Clock,
  XCircle,
  Calendar,
} from 'lucide-react'
import {
  updateCustomerBasicProfile,
  updateCustomerPassword,
  saveCustomerAddress,
  deleteCustomerAddress,
  setDefaultCustomerAddress,
  getLiveCustomerData,
} from '@/actions/profile'
import { logoutForClient } from '@/actions/auth'
import {
  MOBILE_HINT,
  MOBILE_PATTERN,
  PIN_HINT,
  PIN_PATTERN,
  typedMobile,
  typedPin,
} from '@/lib/contactFields'
import { useToast } from '@/context/ToastContext'
import { useCart } from '@/context/CartContext'
import { createClient } from '@/lib/supabase/client'
import ShopProductCard from '@/app/shop/_components/ShopProductCard'
import Logo from '@/components/Logo'
import ShipmentAutoSync from '@/components/ShipmentAutoSync'
import SmartImage from '@/components/SmartImage'
import SortMenu from '@/app/shop/_components/SortMenu'
import { siteImage } from '@/lib/assets'
import { parseProductColors, selectDisplayVariant, sizeVariants } from '@/lib/productVariants'
import ColourDot from '@/components/ColourDot'

// Types

const ACCOUNT_TABS = ['profile', 'orders', 'wishlist', 'addresses', 'settings']

const ORDER_FILTERS = [
  ['all', 'All Orders', Package],
  ['pending', 'Pending', Clock],
  ['transit', 'In Transit', Truck],
  ['delivered', 'Delivered', CheckCircle2],
  ['cancelled', 'Cancelled', XCircle],
]

// Values are the number of days to look back.
const ORDER_RANGES = [
  ['all', 'All Time'],
  ['30', 'Last 30 Days'],
  ['90', 'Last 3 Months'],
  ['180', 'Last 6 Months'],
  ['365', 'Last 12 Months'],
]

function EmptyState({
  text,
  button,
  title = 'No Orders Placed Yet',
  image = 'home/orders-box.webp',
  ratio = 'aspect-[700/628]',
  onClick,
}) {
  const action =
    'relative mt-5 inline-flex items-center gap-3 rounded-2xl bg-gold px-8 py-3.5 text-sm font-extrabold text-ink shadow-gold transition-all hover:-translate-y-0.5 hover:bg-[#E5A100]'
  return (
    <div className="relative py-6 text-center">
      {/* Soft waves in the two bottom corners */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-5 -left-5 h-28 w-1/2 text-[#FFF4D6] sm:-bottom-8 sm:-left-8"
      >
        <path d="M0 20C80 10 130 40 200 75C260 105 330 110 400 120H0Z" fill="currentColor" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-5 -right-5 h-28 w-1/2 text-[#FFF4D6] sm:-bottom-8 sm:-right-8"
      >
        <path d="M400 10C320 20 280 55 210 82C140 108 70 112 0 120H400Z" fill="currentColor" />
      </svg>

      <div className="relative mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-[#FFF6E0]">
        <div className={`relative w-32 ${ratio}`}>
          <SmartImage
            src={siteImage(image)}
            alt=""
            highRes
            className="!object-contain"
          />
        </div>
      </div>
      <h3 className="relative mt-4 font-display text-2xl font-extrabold text-ink">
        {title}
      </h3>
      <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{text}</p>
      {onClick ? (
        <button type="button" onClick={onClick} className={action}>
          <Plus className="h-5 w-5" />
          {button}
        </button>
      ) : (
        <Link prefetch={false} href="/shop" className={action}>
          <ShoppingBag className="h-5 w-5" />
          {button}
        </Link>
      )}
    </div>
  )
}

function toWishlistCard(saved, liveProducts) {
  const live = liveProducts.find((p) => p.id === saved.id)
  const product = live || saved
  return {
    ...product,
    image_url: product.image_url || '/images/fallback.svg',
    variants: live ? sizeVariants(live.product_variants) : [],
    colors: live ? parseProductColors(live.color_name) : [],
  }
}

const FIELD =
  'h-12 w-full rounded-xl border border-ink/10 bg-white pr-4 text-sm font-semibold text-ink shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] transition-all placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:border-gold-bright focus:outline-none focus:ring-4 focus:ring-gold-bright/20 disabled:cursor-not-allowed disabled:bg-cream-deep disabled:text-muted'

// A label with its box, and an optional icon tile that lights up while typing.
function FieldBox({ label, note, icon: Icon, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-extrabold text-ink">
        {label}
        {note && <span className="ml-1 font-medium text-muted">({note})</span>}
      </span>
      <span className="group relative block">
        {children}
        {Icon && (
          <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
        )}
      </span>
    </label>
  )
}

function AccountModal({ title, hint, icon: Icon, onClose, wide, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[100000] animate-fade-in overflow-y-auto bg-ink/70 backdrop-blur-sm">
      <div onClick={onClose} className="flex min-h-full items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
          className={`w-full overflow-hidden rounded-3xl bg-white shadow-2xl ${wide ? 'max-w-xl' : 'max-w-md'}`}
        >
          <div className="flex items-center gap-4 bg-ink px-5 py-5 text-white sm:px-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
              <Icon className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl font-extrabold">{title}</h3>
              <p className="text-xs text-white/70">{hint}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-gold hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-5 sm:p-6">{children}</div>
        </div>
      </div>
    </div>
  )
}

function ModalButtons({ busy, label, onCancel }) {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="h-12 flex-1 rounded-full border border-border text-sm font-bold text-ink transition-colors hover:border-ink"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="flex h-12 flex-1 items-center justify-center rounded-full bg-gold text-sm font-extrabold text-ink shadow-gold transition-colors hover:bg-[#E5A100] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? <RefreshCw className="h-4 w-4 animate-spin" aria-label="Saving" /> : label}
      </button>
    </div>
  )
}

// The navy heading panel at the top of a tab.
function TabBanner({ title, accent, text, image, ratio }) {
  return (
    <div className="relative flex min-h-[150px] items-center overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:min-h-[160px] sm:p-9">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[30%] top-1/2 hidden -translate-y-1/2 opacity-[0.07] grayscale md:block"
      >
        <Logo markOnly onDark className="h-48" />
      </div>
      <div
        aria-hidden="true"
        className="absolute -bottom-20 -right-12 h-36 w-36 rounded-full bg-gold sm:-bottom-40 sm:-right-10 sm:h-80 sm:w-80"
      />
      <div
        aria-hidden="true"
        className={`absolute bottom-0 right-2 h-[52%] sm:right-10 sm:h-[92%] ${ratio}`}
      >
        <SmartImage
          src={siteImage(image)}
          alt=""
          priority
          highRes
          className="!object-contain object-bottom drop-shadow-[0_10px_14px_rgba(11,23,39,0.35)]"
        />
      </div>
      <div className="relative z-10 max-w-[68%] sm:max-w-[62%]">
        <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
          {title} <span className="text-gold-bright">{accent}</span>
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-white/80 sm:mt-3 sm:text-base">{text}</p>
      </div>
    </div>
  )
}

export default function CustomerAccountView({
  initialUser,
  initialProfile,
  initialAddresses,
  initialOrders,
  isLoggedIn,
}) {
  const router = useRouter()
  const { showToast } = useToast()
  const { addToCart, openCart } = useCart()

  // Active navigation tab
  // The open tab is kept in the address, so links such as /profile?tab=orders work.
  const requestedTab = useSearchParams().get('tab')
  const activeTab = ACCOUNT_TABS.includes(requestedTab) ? requestedTab : 'profile'
  const setActiveTab = (tab) =>
    window.history.pushState(null, '', tab === 'profile' ? '/profile' : `/profile?tab=${tab}`)

  // Filters on the "My Orders" tab
  const [orderFilter, setOrderFilter] = useState('all')
  const [orderRange, setOrderRange] = useState('all')

  // Live state (100% Real Supabase Data)
  const [user, setUser] = useState(initialUser)
  const [profile, setProfile] = useState(() => ({
    full_name: initialProfile?.full_name || initialUser?.full_name || 'User',
    email: initialProfile?.email || initialUser?.email || 'user@example.com',
    phone: initialProfile?.phone || '',
  }))
  const [addresses, setAddresses] = useState(initialAddresses || [])
  const [orders, setOrders] = useState(initialOrders || [])
  // Take the new list after a page refresh (e.g. a Shiprocket sync).
  useEffect(() => {
    setOrders(initialOrders || [])
  }, [initialOrders])

  // Live wishlist count from localStorage
  const [wishlistCount, setWishlistCount] = useState(0)
  const [wishlistItems, setWishlistItems] = useState([])
  const [dbProducts, setDbProducts] = useState([])

  // Selected Product Information Modal state
  const [selectedProductItem, setSelectedProductItem] = useState(null)

  // Modals
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false)

  // Form states
  const [editProfileForm, setEditProfileForm] = useState({
    fullName: profile.full_name || '',
    phone: profile.phone || '',
  })
  const [passwordForm, setPasswordForm] = useState({
    newPassword: '',
    confirmPassword: '',
  })
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    phone: '',
    alternatePhone: '',
    street: '',
    addressLine2: '',
    city: '',
    state: '',
    zipCode: '',
    isDefault: false,
  })

  const [isSaving, setIsSaving] = useState(false)

  // Fetch live products from Supabase to ensure all items in wishlist are fully populated
  useEffect(() => {
    async function fetchProducts() {
      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('products')
          .select(
            `
            id, name, slug, category_id, is_featured, is_active, badge, rating, review_count, color_name, price, "oldPrice", featured_image_url,
            product_images ( image_url ),
            product_variants ( id, variant_name, price, original_price, stock_quantity, is_active )
          `
          )
          .eq('is_active', true)
          .order('created_at', { ascending: false })

        if (!error && Array.isArray(data)) {
          const { data: categoryRows } = await supabase.from('categories').select('id, name')
          const categoryNames = new Map((categoryRows || []).map((c) => [c.id, c.name]))

          // Everything below comes straight from the product rows — price from
          // the live variant, discount only when a real original price exists.
          const formatted = data.map((p) => {
            const variant = selectDisplayVariant(p.product_variants)
            const price = Number(p.price || variant?.price || 0)
            const original = p.oldPrice
              ? Number(p.oldPrice)
              : variant?.original_price
                ? Number(variant.original_price)
                : null
            const hasDiscount = original !== null && original > price
            const activeVariants = (p.product_variants || []).filter((v) => v.is_active !== false)

            return {
              id: p.id,
              variant_id: variant?.id || null,
              slug: p.slug || p.id,
              name: p.name,
              category_id: p.category_id,
              category_name: categoryNames.get(p.category_id) || '',
              price,
              oldPrice: hasDiscount ? original : undefined,
              discount: hasDiscount
                ? `${Math.round(((original - price) / original) * 100)}% OFF`
                : undefined,
              image_url: p.featured_image_url || p.product_images?.[0]?.image_url || '',
              badge: p.badge || undefined,
              rating: Number(p.rating) || 0,
              review_count: Number(p.review_count) || 0,
              sizes: Array.from(new Set(activeVariants.map((v) => v.variant_name).filter(Boolean))),
              in_stock: activeVariants.some((v) => (v.stock_quantity || 0) > 0),
              is_active: true,
              color_name: p.color_name,
              product_images: p.product_images,
              gallery_images: (p.product_images || []).map((img) => img.image_url),
              product_variants: p.product_variants,
            }
          })
          setDbProducts(formatted)
        }
      } catch (err) {
        console.warn('Could not fetch DB products for profile wishlist:', err)
      }
    }
    fetchProducts()
  }, [])

  // Sync wishlist from localStorage & listen for changes
  useEffect(() => {
    function loadWishlist() {
      try {
        const saved = localStorage.getItem('sinetero_wishlist')
        const activeMap = {}
        if (saved) {
          const parsed = JSON.parse(saved)
          Object.keys(parsed).forEach((k) => {
            if (parsed[k]) activeMap[k] = true
          })
        }
        const activeIds = Object.keys(activeMap)
        setWishlistCount(activeIds.length)

        let cachedMap = {}
        const cachedRaw = localStorage.getItem('sinetero_wishlist_products')
        if (cachedRaw) {
          try {
            cachedMap = JSON.parse(cachedRaw)
          } catch {}
        }

        const list = []
        const foundIds = new Set()

        // 1. Check cached products in localStorage
        activeIds.forEach((id) => {
          if (cachedMap[id] && !foundIds.has(id)) {
            list.push(cachedMap[id])
            foundIds.add(id)
          }
        })

        // 2. Check live DB products
        dbProducts.forEach((p) => {
          if (activeMap[p.id] && !foundIds.has(p.id)) {
            list.push(p)
            foundIds.add(p.id)
          }
        })

        setWishlistItems(list)
      } catch (e) {
        // ignore fallback
      }
    }
    loadWishlist()
    window.addEventListener('sinetero-wishlist-change', loadWishlist)
    window.addEventListener('storage', loadWishlist)
    return () => {
      window.removeEventListener('sinetero-wishlist-change', loadWishlist)
      window.removeEventListener('storage', loadWishlist)
    }
  }, [dbProducts])

  // Remove product from wishlist via card heart button
  const handleToggleWishlistFromCard = (productId) => {
    try {
      let currentMap = {}
      const saved = localStorage.getItem('sinetero_wishlist')
      if (saved) currentMap = JSON.parse(saved)
      delete currentMap[productId]
      localStorage.setItem('sinetero_wishlist', JSON.stringify(currentMap))

      let cachedProducts = {}
      try {
        const raw = localStorage.getItem('sinetero_wishlist_products')
        if (raw) cachedProducts = JSON.parse(raw)
      } catch {}
      delete cachedProducts[productId]
      localStorage.setItem('sinetero_wishlist_products', JSON.stringify(cachedProducts))

      window.dispatchEvent(new Event('sinetero-wishlist-change'))
      setWishlistItems((prev) => prev.filter((p) => p.id !== productId))
      setWishlistCount((prev) => Math.max(0, prev - 1))
      showToast('Removed from wishlist', 'info')
    } catch (err) {
      console.error('Wishlist toggle error:', err)
    }
  }

  // Supabase Real-time updates subscription for current user
  useEffect(() => {
    if (!user?.id) return

    try {
      const supabase = createClient()
      const channel = supabase
        .channel(`customer-account-live-${user.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders', filter: `user_id=eq.${user.id}` },
          async () => {
            const fresh = await getLiveCustomerData()
            if (fresh.success && fresh.orders && fresh.orders.length > 0) {
              const freshOrders = fresh.orders
              setOrders(freshOrders)
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
          async () => {
            const fresh = await getLiveCustomerData()
            if (fresh.success && fresh.profile) {
              setProfile((prev) => ({
                ...prev,
                full_name: fresh.profile.full_name || prev.full_name,
                phone: fresh.profile.phone || prev.phone,
              }))
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'addresses', filter: `user_id=eq.${user.id}` },
          async () => {
            const fresh = await getLiveCustomerData()
            if (fresh.success && fresh.addresses && fresh.addresses.length > 0) {
              setAddresses(fresh.addresses)
            }
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(channel)
      }
    } catch (err) {
      console.warn('Realtime channel initialization error:', err)
    }
  }, [user?.id])

  // Stat metrics (100% Real Supabase Data)
  const stats = useMemo(() => {
    const total = orders.length
    const inTransit = orders.filter((o) => {
      const s = (o.order_status || '').toLowerCase()
      return (
        s === 'shipped' ||
        s === 'in transit' ||
        s === 'in_transit' ||
        s === 'out for delivery' ||
        s === 'out_for_delivery'
      )
    }).length
    const delivered = orders.filter(
      (o) => (o.order_status || '').toLowerCase() === 'delivered'
    ).length

    return {
      total,
      inTransit,
      delivered,
      wishlist: wishlistCount,
    }
  }, [orders, wishlistCount])

  // Default address (100% Real Supabase Data)
  const defaultAddress = useMemo(() => {
    return addresses.find((a) => a.is_default) || addresses[0] || null
  }, [addresses])

  // Helper date formatter
  const formatDate = (isoString) => {
    if (!isoString) return '—'
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    } catch (e) {
      return isoString
    }
  }

  // Handle "Buy Again"
  const handleBuyAgain = (order) => {
    if (!order.order_items || order.order_items.length === 0) {
      showToast('Product details unavailable for re-order', 'error')
      return
    }

    // Re-add every line with its real variant and quantity.
    order.order_items.forEach((item) => {
      addToCart(
        {
          id: item.product_id || item.id,
          variant_id: item.variant_id,
          name: item.product_name,
          price: Number(item.price_at_purchase),
          image_url: item.image_url || '',
          variant_name: item.variant_name || undefined,
        },
        { quantity: item.quantity, skipFly: true }
      )
    })

    const totalUnits = order.order_items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 1),
      0
    )
    showToast(`Added ${totalUnits} ${totalUnits === 1 ? 'item' : 'items'} to your bag!`, 'success')
    openCart()
  }

  // Handle Logout
  const handleLogout = async () => {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Client signout error:', err)
    }
    try {
      await logoutForClient()
    } catch (e) {
      console.error('Logout error:', e)
    }
    localStorage.removeItem('sinetero-customer-profile')
    showToast('Logged out successfully', 'info')
    window.location.href = '/login'
  }

  // Handle Save Profile to Supabase
  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setIsSaving(true)

    const res = await updateCustomerBasicProfile({
      fullName: editProfileForm.fullName,
      phone: editProfileForm.phone,
    })

    setIsSaving(false)

    if (res.error) {
      showToast(res.error, 'error')
      return
    }

    setProfile((prev) => ({
      ...prev,
      full_name: editProfileForm.fullName,
      phone: editProfileForm.phone,
    }))
    setIsEditProfileOpen(false)
    showToast('Profile updated successfully!', 'success')
  }

  // Handle Change Password in Supabase
  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (passwordForm.newPassword.length < 8) {
      showToast('Password must be at least 8 characters long', 'error')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('Passwords do not match', 'error')
      return
    }

    setIsSaving(true)
    const res = await updateCustomerPassword(passwordForm.newPassword)
    setIsSaving(false)

    if (res.error) {
      showToast(res.error, 'error')
      return
    }

    setPasswordForm({ newPassword: '', confirmPassword: '' })
    setIsChangePasswordOpen(false)
    showToast('Password changed successfully!', 'success')
  }

  // Handle Save / Add Address in Supabase
  const handleSaveAddress = async (e) => {
    e.preventDefault()
    setIsSaving(true)

    const res = await saveCustomerAddress({
      id: addressForm.id,
      fullName: addressForm.fullName,
      phone: addressForm.phone,
      alternatePhone: addressForm.alternatePhone,
      street: addressForm.street,
      addressLine2: addressForm.addressLine2,
      city: addressForm.city,
      state: addressForm.state,
      zipCode: addressForm.zipCode,
      isDefault: addressForm.isDefault,
    })

    setIsSaving(false)

    if (res.error) {
      showToast(res.error, 'error')
      return
    }

    if (addressForm.id) {
      setAddresses((prev) =>
        prev.map((addr) =>
          addr.id === addressForm.id
            ? {
                ...addr,
                id: res.id || addr.id,
                full_name: addressForm.fullName,
                phone: addressForm.phone,
                alternate_phone: addressForm.alternatePhone,
                address_line_1: addressForm.street,
                address_line_2: addressForm.addressLine2,
                city: addressForm.city,
                state: addressForm.state,
                postal_code: addressForm.zipCode,
                is_default: addressForm.isDefault,
              }
            : addressForm.isDefault
              ? { ...addr, is_default: false }
              : addr
        )
      )
    } else {
      const newAddress = {
        id: res.id || `addr-${Date.now()}`,
        full_name: addressForm.fullName,
        phone: addressForm.phone,
        alternate_phone: addressForm.alternatePhone,
        address_line_1: addressForm.street,
        address_line_2: addressForm.addressLine2,
        city: addressForm.city,
        state: addressForm.state,
        postal_code: addressForm.zipCode,
        is_default: addressForm.isDefault || addresses.length === 0,
      }
      setAddresses((prev) =>
        addressForm.isDefault
          ? [newAddress, ...prev.map((a) => ({ ...a, is_default: false }))]
          : [...prev, newAddress]
      )
    }

    setIsAddressModalOpen(false)
    showToast('Address saved successfully!', 'success')
  }

  // Handle Delete Address in Supabase
  const handleDeleteAddress = async (addressId) => {
    if (!confirm('Are you sure you want to delete this address?')) return

    const res = await deleteCustomerAddress(addressId)
    if (res.error) {
      showToast(res.error, 'error')
      return
    }

    setAddresses((prev) => prev.filter((a) => a.id !== addressId))
    showToast('Address deleted', 'info')
  }

  // Handle Set Default Address in Supabase
  const handleSetDefaultAddress = async (addressId) => {
    const res = await setDefaultCustomerAddress(addressId)
    if (res.error) {
      showToast(res.error, 'error')
      return
    }

    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        is_default: a.id === addressId,
      }))
    )
    showToast('Default address updated!', 'success')
  }

  // Orders left after the status and date filters
  const orderGroup = (order) => {
    const status = (order.order_status || '').toLowerCase().replace(/[_ ]/g, '')
    if (status === 'delivered' || status === 'cancelled') return status
    return ['shipped', 'intransit', 'outfordelivery'].includes(status) ? 'transit' : 'pending'
  }
  const since = orderRange === 'all' ? 0 : Date.now() - Number(orderRange) * 24 * 60 * 60 * 1000
  const shownOrders = orders.filter(
    (order) =>
      (orderFilter === 'all' || orderGroup(order) === orderFilter) &&
      (!since || new Date(order.created_at).getTime() >= since)
  )

  const openNewAddress = () => {
    setAddressForm({
      id: undefined,
      fullName: profile.full_name || '',
      phone: profile.phone || '',
      alternatePhone: '',
      street: '',
      addressLine2: '',
      city: '',
      state: '',
      zipCode: '',
      isDefault: addresses.length === 0,
    })
    setIsAddressModalOpen(true)
  }

  // Navigation Items
  const navTabs = [
    { key: 'profile', label: 'My Profile', icon: User },
    { key: 'orders', label: 'My Orders', icon: Package },
    { key: 'wishlist', label: 'Wishlist', icon: Heart },
    { key: 'addresses', label: 'Addresses', icon: MapPin },
    { key: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-cream pb-16 font-sans text-ink antialiased selection:bg-gold selection:text-ink">
      {/* Main Container */}
      <div className="mx-auto max-w-wrap px-4 pt-5 md:px-10 md:pt-8 lg:px-16 xl:px-28">
        {/* Phone and tablet menu: every tab and Logout stay in view */}
        <nav aria-label="Account" className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:hidden">
          {navTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 text-xs font-bold text-ink transition-colors ${
                  isActive ? 'border-gold bg-gold shadow-gold' : 'border-border bg-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-1 py-3 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100"
          >
            <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.8} />
            <span>Logout</span>
          </button>
        </nav>

        {/* Dual-Column Layout */}
        <div className="flex flex-col lg:flex-row gap-6 xl:gap-8 items-start">
          {/* ══════════════════════════════════════════════════
              LEFT SIDEBAR (Desktop)
             ══════════════════════════════════════════════════ */}
          <aside className="no-scrollbar sticky top-[calc(96px+var(--announcement-h,0px))] hidden max-h-[calc(100vh-112px-var(--announcement-h,0px))] w-64 shrink-0 flex-col overflow-y-auto rounded-3xl border border-border bg-white p-5 shadow-soft lg:flex xl:w-72">
            <div className="pb-5 text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-gold text-white shadow-gold">
                <span className="font-display text-4xl font-extrabold uppercase text-ink">
                  {(profile.full_name || profile.email || 'S').trim().charAt(0)}
                </span>
              </div>
              <h2 className="mt-3.5 truncate px-2 font-display text-2xl font-extrabold text-ink">
                {profile.full_name || 'User'}
              </h2>
              <p className="mt-0.5 truncate px-2 text-xs font-medium text-muted">
                {profile.email || 'user@example.com'}
              </p>
            </div>

            <nav aria-label="Account" className="space-y-1.5">
              {navTabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full items-center gap-3.5 rounded-2xl px-4 py-3 text-sm font-bold text-ink transition-colors ${
                      isActive ? 'bg-gold shadow-gold' : 'hover:bg-cream-deep'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
              <div className="mx-3 !my-3 border-t border-border" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3.5 rounded-2xl px-4 py-3 text-sm font-bold text-ink transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.8} />
                <span>Logout</span>
              </button>
            </nav>

            {/* Shortcut to the store */}
            <div className="relative mt-6 overflow-hidden rounded-2xl bg-ink p-5 text-white">
              <div
                aria-hidden="true"
                className="absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-gold"
              />
              <div aria-hidden="true" className="absolute bottom-0 right-0 aspect-[1100/1172] h-[96%]">
                <SmartImage
                  src={siteImage('home/profile-duo.webp')}
                  alt=""
                  highRes
                  className="!object-contain object-right-bottom"
                />
              </div>
              <div className="relative">
                <p className="max-w-[130px] font-display text-lg font-extrabold leading-tight">
                  Explore New <span className="text-gold-bright">Collection</span>
                </p>
                <Link
                  prefetch={false}
                  href="/shop"
                  className="mt-4 inline-flex rounded-full bg-gold px-5 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-white"
                >
                  Shop Now
                </Link>
              </div>
            </div>
          </aside>

          {/* ══════════════════════════════════════════════════
              RIGHT MAIN CONTENT AREA
             ══════════════════════════════════════════════════ */}
          <main className="flex-1 w-full min-w-0">
            {/* If on a tab other than 'profile', show a return to dashboard breadcrumb */}
            {activeTab !== 'profile' &&
              (() => {
                const tab = navTabs.find((t) => t.key === activeTab)
                const TabIcon = tab?.icon || Package
                return (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="rounded-full border border-border bg-white px-5 py-2.5 text-sm font-bold text-ink shadow-soft transition-colors hover:border-ink"
                    >
                      Back to Account Dashboard
                    </button>
                    <span className="hidden items-center gap-2.5 rounded-full border border-border bg-white px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-ink shadow-soft sm:flex">
                      <TabIcon className="h-4 w-4 text-gold" />
                      {activeTab} view
                    </span>
                  </div>
                )
              })()}

            {/* TAB: DASHBOARD */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                {/* 1. Welcome banner */}
                <div className="relative flex min-h-[170px] items-center overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card sm:min-h-[200px] sm:p-10">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[30%] top-1/2 hidden -translate-y-1/2 opacity-[0.07] grayscale md:block"
                  >
                    <Logo markOnly onDark className="h-56" />
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-16 -right-12 h-36 w-36 rounded-full bg-gold sm:-bottom-32 sm:-right-10 sm:h-80 sm:w-80"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 right-1 aspect-[1100/1172] h-[62%] sm:right-8 sm:h-[88%]"
                  >
                    <SmartImage
                      src={siteImage('home/profile-duo.webp')}
                      alt=""
                      priority
                      highRes
                      className="!object-contain object-bottom drop-shadow-[0_10px_14px_rgba(11,23,39,0.35)]"
                    />
                  </div>

                  <div className="relative z-10 max-w-[66%] sm:max-w-[62%]">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl xl:text-5xl">
                      Hello,{' '}
                      <span className="text-gold-bright">
                        {(profile.full_name || user?.full_name || 'there').trim().split(' ')[0]}
                      </span>{' '}
                    </h1>
                    <p className="mt-2 text-xs leading-relaxed text-white/80 sm:mt-3 sm:text-base">
                      Manage your orders, addresses, and account settings all in one place.
                    </p>
                  </div>
                </div>

                {/* 2. Numbers */}
                <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
                  {[
                    [ShoppingBag, stats.total, 'Total Orders', 'orders', 'bg-[#FFF0C7] text-gold'],
                    [Truck, stats.inTransit, 'In Transit', 'orders', 'bg-sky-100 text-[#1768C4]'],
                    [CheckCircle2, stats.delivered, 'Delivered', 'orders', 'bg-emerald-100 text-emerald-600'],
                    [Heart, stats.wishlist, 'Wishlist Items', 'wishlist', 'bg-rose-100 text-rose-600'],
                  ].map(([Icon, value, label, tab, tone]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-white p-3 text-left shadow-soft transition-all hover:-translate-y-1 hover:border-gold-bright sm:gap-4 sm:p-6"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 sm:h-16 sm:w-16 sm:rounded-2xl ${tone}`}
                      >
                        <Icon className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={1.8} />
                      </span>
                      <span>
                        <span className="block font-display text-2xl font-extrabold leading-none text-ink sm:text-3xl">
                          {value}
                        </span>
                        <span className="mt-1.5 block text-[11px] font-semibold leading-tight text-muted min-[400px]:text-xs sm:text-sm">
                          {label}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                {/* 3. Recent orders */}
                <div className="relative space-y-4 overflow-hidden rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-8">
                  <div className="flex items-center justify-between gap-3 border-b border-border pb-5">
                    <div className="flex items-center gap-4">
                      <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0C7] text-gold min-[400px]:flex">
                        <ShoppingBag className="h-7 w-7" strokeWidth={1.8} />
                      </span>
                      <div>
                        <h2 className="whitespace-nowrap font-display text-lg font-extrabold text-ink sm:text-2xl">
                          Recent Orders
                        </h2>
                        <p className="mt-0.5 hidden text-xs text-muted sm:block sm:text-sm">
                          Your most recent purchases & delivery updates
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="shrink-0 text-sm font-extrabold text-gold transition-colors hover:text-gold-dark"
                    >
                      View All
                    </button>
                  </div>

                  {/* Orders List */}
                  <div className="space-y-3.5 pt-1">
                    {orders.length > 0 ? (
                      orders.slice(0, 3).map((order, idx) => {
                        const firstItem = order.order_items?.[0]
                        const status = order.order_status?.toLowerCase() || 'pending'
                        const isItemDelivered = status === 'delivered'

                        const itemThumb = firstItem?.image_url || ''

                        return (
                          <div
                            key={order.id || order.order_number}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-3.5 sm:p-4 rounded-2xl border border-gray-100 hover:border-gray-200 hover:bg-gray-50/50 transition-all"
                          >
                            <div
                              onClick={() => router.push(`/orders/${order.id}`)}
                              className="flex items-center gap-3.5 min-w-0 cursor-pointer group"
                              title="View order details & tracking"
                            >
                              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gray-50 overflow-hidden relative shrink-0 border border-gray-100 group-hover:border-gold transition-colors flex items-center justify-center">
                                {itemThumb ? (
                                  <Image
                                    src={itemThumb}
                                    alt={firstItem?.product_name || order.order_number}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <Package className="w-6 h-6 text-gray-300" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-gold transition-colors truncate">
                                    {firstItem?.product_name || `Order #${order.order_number}`}
                                  </h3>
                                  <span className="text-[10px] text-gold bg-amber-50 font-bold px-1.5 py-0.2 rounded opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                    Details
                                  </span>
                                </div>
                                <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5">
                                  {formatDate(order.created_at)}
                                </p>
                                <p className="text-[11px] sm:text-xs text-gray-500 font-medium">
                                  <ColourDot productId={firstItem?.product_id} variant={firstItem?.variant_name} />
                                  {firstItem?.variant_name ? `${firstItem.variant_name} • ` : ''}
                                  {(() => {
                                    const units = (order.order_items || []).reduce(
                                      (sum, item) => sum + (Number(item.quantity) || 1),
                                      0
                                    )
                                    return `${units} ${units === 1 ? 'item' : 'items'}`
                                  })()}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                              {/* Status Badge */}
                              {isItemDelivered ? (
                                <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center gap-1">
                                  <Check className="w-3 h-3" />
                                  Delivered
                                </span>
                              ) : status === 'cancelled' ? (
                                <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100">
                                  Cancelled
                                </span>
                              ) : status === 'shipped' ||
                                status === 'in transit' ||
                                status === 'in_transit' ||
                                status === 'out for delivery' ? (
                                <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-[#1F4B86] border border-sky-100 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#2F66AD] animate-pulse" />
                                  {status === 'shipped' ? 'Shipped' : 'In Transit'}
                                </span>
                              ) : status === 'processing' ? (
                                <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-100">
                                  Processing
                                </span>
                              ) : (
                                <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                                  Order Placed
                                </span>
                              )}

                              {/* Price */}
                              <span className="text-xs sm:text-sm font-bold text-gray-900">
                                ₹{Number(order.total_amount).toLocaleString('en-IN')}
                              </span>

                              {/* Action Button */}
                              <Link
                                prefetch={false}
                                href={`/orders/${order.id}`}
                                className="bg-ink hover:bg-gold text-white hover:text-ink text-xs font-bold px-4 py-1.5 rounded-full transition-all whitespace-nowrap"
                              >
                                View Details
                              </Link>
                              {isItemDelivered && (
                                <button
                                  onClick={() => handleBuyAgain(order)}
                                  className="text-xs font-semibold text-gold border border-gold hover:bg-gold hover:text-ink px-3.5 py-1.5 rounded-full transition-all shadow-2xs whitespace-nowrap"
                                >
                                  Buy Again
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })
                    ) : (
                      <EmptyState
                        text="Your orders will appear here once you place a checkout."
                        button="Explore New Drops"
                      />
                    )}
                  </div>
                </div>

                {/* Addresses and account settings */}
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="flex flex-col rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-6">
                    <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0C7] text-gold">
                          <MapPin className="h-6 w-6" strokeWidth={1.8} />
                        </span>
                        <div>
                          <h2 className="font-display text-lg font-extrabold text-ink sm:text-xl">
                            Manage Addresses
                          </h2>
                          <p className="text-xs text-muted">Where your orders are delivered</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('addresses')}
                        className="shrink-0 text-sm font-extrabold text-gold transition-colors hover:text-gold-dark"
                      >
                        View All
                      </button>
                    </div>

                    {addresses.length > 0 && defaultAddress ? (
                      <div className="mt-4 flex flex-1 flex-col rounded-2xl border border-gold-bright bg-[#FFF8E6] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="rounded-full bg-gold px-3 py-1 text-[11px] font-extrabold text-ink">
                            Default
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                                setAddressForm({
                                  id: defaultAddress.id,
                                  fullName: defaultAddress.full_name || profile.full_name || '',
                                  phone: defaultAddress.phone || profile.phone || '',
                                  alternatePhone: defaultAddress.alternate_phone || '',
                                  street: defaultAddress.address_line_1 || '',
                                  addressLine2: defaultAddress.address_line_2 || '',
                                  city: defaultAddress.city || '',
                                  state: defaultAddress.state || '',
                                  zipCode: defaultAddress.postal_code || '',
                                  isDefault: true,
                                })
                                setIsAddressModalOpen(true)
                            }}
                            className="flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-bold text-ink transition-colors hover:border-ink"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </button>
                        </div>
                        <p className="mt-3 break-words font-display text-base font-extrabold text-ink">
                          {defaultAddress.address_line_1}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {defaultAddress.address_line_2
                            ? `${defaultAddress.address_line_2}, `
                            : ''}
                          {defaultAddress.city}, {defaultAddress.state} -{' '}
                          {defaultAddress.postal_code}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl bg-[#FFF8E6] px-4 py-6 text-center">
                        <div className="relative aspect-[760/553] w-24">
                          <SmartImage
                            src={siteImage('home/address-map.webp')}
                            alt=""
                            highRes
                            className="!object-contain"
                          />
                        </div>
                        <p className="mt-3 text-sm font-semibold text-ink">
                          No delivery address saved yet.
                        </p>
                        <button
                          type="button"
                          onClick={openNewAddress}
                          className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-extrabold text-ink shadow-gold transition-colors hover:bg-[#E5A100]"
                        >
                          <Plus className="h-4 w-4" /> Add Address
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-6">
                    <div className="flex items-center gap-3.5 border-b border-border pb-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0C7] text-gold">
                        <Settings className="h-6 w-6" strokeWidth={1.8} />
                      </span>
                      <div>
                        <h2 className="font-display text-lg font-extrabold text-ink sm:text-xl">
                          Account Settings
                        </h2>
                        <p className="text-xs text-muted">Your details and security</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-1 flex-col gap-3">
                      {[
                        [
                          User,
                          'Edit Profile',
                          'Change your name and phone number',
                          () => {
                            setEditProfileForm({
                              fullName: profile.full_name || '',
                              phone: profile.phone || '',
                            })
                            setIsEditProfileOpen(true)
                          },
                        ],
                        [
                          Lock,
                          'Change Password',
                          'Set a new password for your account',
                          () => setIsChangePasswordOpen(true),
                        ],
                      ].map(([Icon, title, detail, open]) => (
                        <button
                          key={title}
                          type="button"
                          onClick={open}
                          className="group flex flex-1 items-center gap-4 rounded-2xl border border-border p-4 text-left transition-all hover:border-gold-bright hover:bg-[#FFF8E6]"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-gold-bright transition-colors group-hover:bg-gold group-hover:text-ink">
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-extrabold text-ink">{title}</span>
                            <span className="mt-0.5 block text-xs text-muted">{detail}</span>
                          </span>
                          <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-ink" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: MY ORDERS VIEW */}
            {activeTab === 'orders' && (
              <div className="space-y-5">
                <ShipmentAutoSync />
                <TabBanner
                  title="My Orders"
                  accent="History"
                  text="View all past and current deliveries, track shipments, and re-order with 1-click."
                  image="home/orders-bags.webp"
                  ratio="aspect-[760/637]"
                />

                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                    {ORDER_FILTERS.map(([key, label, FilterIcon]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setOrderFilter(key)}
                        aria-pressed={orderFilter === key}
                        className={`flex shrink-0 items-center gap-2.5 rounded-full border px-5 py-3 text-sm font-extrabold text-ink shadow-soft transition-colors ${
                          orderFilter === key
                            ? 'border-gold-bright bg-[#FFF0C7]'
                            : 'border-border bg-white hover:border-ink'
                        }`}
                      >
                        <FilterIcon className="h-4 w-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="self-end">
                    <SortMenu
                      value={orderRange}
                      onChange={setOrderRange}
                      options={ORDER_RANGES}
                      label="Order date"
                      Icon={Calendar}
                    />
                  </div>
                </div>

                {orders.length > 0 && shownOrders.length === 0 ? (
                  <div className="rounded-3xl border border-border bg-white p-10 text-center shadow-soft">
                    <p className="font-display text-xl font-extrabold text-ink">
                      No orders match this filter
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderFilter('all')
                        setOrderRange('all')
                      }}
                      className="mt-4 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-gold hover:text-ink"
                    >
                      Show all orders
                    </button>
                  </div>
                ) : orders.length > 0 ? (
                  <div className="space-y-4">
                    {shownOrders.map((order) => (
                      <div
                        key={order.id}
                        className="border border-gray-200/80 rounded-2xl p-4 sm:p-6 bg-white hover:border-gold/40 transition-all space-y-4 shadow-2xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm sm:text-base text-gray-900">
                                Order #{order.order_number}
                              </span>
                              <span
                                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                                  order.order_status?.toLowerCase() === 'delivered'
                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                    : 'bg-sky-50 text-sky-600 border border-sky-200'
                                }`}
                              >
                                {order.order_status}
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Placed on {formatDate(order.created_at)}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-base font-extrabold text-gray-900">
                              ₹{Number(order.total_amount).toLocaleString('en-IN')}
                            </span>
                            <Link
                              prefetch={false}
                              href={`/orders/${order.id}`}
                              className="bg-ink hover:bg-gold text-white hover:text-ink text-xs font-bold px-4 py-1.5 rounded-full transition-all"
                            >
                              View Details
                            </Link>
                            <button
                              onClick={() => handleBuyAgain(order)}
                              className="bg-gold hover:bg-[#E5A100] text-ink text-xs font-bold px-4 py-1.5 rounded-full transition-all shadow-gold"
                            >
                              Buy Again
                            </button>
                          </div>
                        </div>

                        {/* Items in order (Clickable for Product Information Modal) */}
                        {order.order_items && order.order_items.length > 0 && (
                          <div className="space-y-2.5">
                            {order.order_items.map((item) => (
                              <div
                                key={item.id}
                                onClick={() => setSelectedProductItem({ item, order })}
                                className="flex items-center justify-between text-xs sm:text-sm p-2 rounded-2xl hover:bg-amber-50/50 transition-all cursor-pointer group border border-transparent hover:border-gold/20"
                                title="Click to view product details"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gray-50 overflow-hidden relative shrink-0 border border-gray-200/80 group-hover:border-gold transition-colors flex items-center justify-center">
                                    {item.image_url ? (
                                      <Image
                                        src={item.image_url}
                                        alt={item.product_name}
                                        fill
                                        className="object-cover group-hover:scale-105 transition-transform"
                                      />
                                    ) : (
                                      <Package className="w-5 h-5 text-gray-300" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-bold text-gray-900 group-hover:text-gold transition-colors truncate flex items-center gap-1.5">
                                      <span>{item.product_name}</span>
                                      <span className="text-[10px] text-gold font-bold bg-amber-50 px-1.5 py-0.2 rounded opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                        Details
                                      </span>
                                    </div>
                                    <div className="text-xs text-gray-400 mt-0.5">
                                      <ColourDot productId={item.product_id} variant={item.variant_name} />
                                      {item.variant_name || 'Standard'} × {item.quantity}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-bold text-gray-900">
                                  ₹{Number(item.line_total).toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Tracking info */}
                        {order.tracking_number && (
                          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 bg-gray-50/50 p-3 rounded-2xl">
                            <div>
                              <span>
                                Tracking:{' '}
                                <strong className="text-gray-800">{order.tracking_number}</strong>
                              </span>
                            </div>
                            <Link
                              prefetch={false}
                              href={`/orders/${order.id}`}
                              className="text-gold font-bold hover:underline"
                            >
                              Live Tracking
                            </Link>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-8">
                    <EmptyState
                      text="You haven't placed any orders yet. Browse our exclusive streetwear collection and get your favorite hoodie delivered!"
                      button="Start Shopping"
                    />
                  </div>
                )}
              </div>
            )}

            {/* TAB: WISHLIST VIEW */}
            {activeTab === 'wishlist' && (
              <div className="space-y-5">
                <TabBanner
                  title="My"
                  accent="Wishlist"
                  text="Keep track of your favorite hoodies, tees and streetwear drops."
                  image="home/wishlist-rack.webp"
                  ratio="aspect-[1100/895]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 rounded-full border border-gold-bright bg-[#FFF0C7] px-5 py-3 text-sm font-extrabold text-ink shadow-soft">
                    <Heart className="h-4 w-4" />
                    Saved Items
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs">
                      {wishlistItems.length}
                    </span>
                  </span>
                  <Link
                    prefetch={false}
                    href="/wishlist"
                    className="rounded-full border border-border bg-white px-5 py-3 text-sm font-extrabold text-ink shadow-soft transition-colors hover:border-ink"
                  >
                    Full Wishlist Page
                  </Link>
                </div>

                {wishlistItems.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-4">
                    {wishlistItems.map((item) => (
                      <ShopProductCard
                        key={item.id}
                        product={toWishlistCard(item, dbProducts)}
                        isWishlisted
                        onToggleWishlist={handleToggleWishlistFromCard}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-8">
                    <EmptyState
                      title="Your Wishlist is Empty"
                      text="You haven't saved any streetwear drops yet. Explore our newest drops and tap the heart icon to save them here."
                      button="Explore Collection"
                      image="home/wishlist-bags.webp"
                      ratio="aspect-[1100/778]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* TAB: ADDRESSES VIEW */}
            {activeTab === 'addresses' && (
              <div className="space-y-5">
                <TabBanner
                  title="Saved"
                  accent="Addresses"
                  text="Manage delivery locations for quick 1-click checkout."
                  image="home/address-map.webp"
                  ratio="aspect-[760/553]"
                />

                {addresses.length > 0 ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="flex items-center gap-2.5 rounded-full border border-gold-bright bg-[#FFF0C7] px-5 py-3 text-sm font-extrabold text-ink shadow-soft">
                        <MapPin className="h-4 w-4" />
                        Your Addresses
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs">
                          {addresses.length}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={openNewAddress}
                        className="flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-extrabold text-ink shadow-gold transition-colors hover:bg-[#E5A100]"
                      >
                        <Plus className="h-4 w-4" /> Add New Address
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className={`flex flex-col rounded-3xl border bg-white p-5 shadow-soft transition-all sm:p-6 ${
                            addr.is_default ? 'border-gold-bright' : 'border-border hover:border-ink/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0C7] text-gold">
                                <MapPin className="h-5 w-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-display text-lg font-extrabold text-ink">
                                  {addr.full_name}
                                </p>
                                <p className="text-xs font-semibold text-muted">{addr.phone}</p>
                              </div>
                            </div>
                            {addr.is_default && (
                              <span className="shrink-0 rounded-full bg-gold px-3 py-1 text-[11px] font-extrabold text-ink">
                                Default
                              </span>
                            )}
                          </div>

                          <p className="mt-4 break-words text-sm leading-relaxed text-muted">
                            {addr.address_line_1} {addr.address_line_2 || ''}
                            <br />
                            {addr.city}, {addr.state} - {addr.postal_code}
                          </p>

                          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
                            {!addr.is_default ? (
                              <button
                                type="button"
                                onClick={() => handleSetDefaultAddress(addr.id)}
                                className="text-sm font-extrabold text-gold hover:text-gold-dark"
                              >
                                Set as Default
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-muted">
                                Used at checkout
                              </span>
                            )}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                setAddressForm({
                                  id: addr.id,
                                  fullName: addr.full_name,
                                  phone: addr.phone,
                                  alternatePhone: addr.alternate_phone || '',
                                  street: addr.address_line_1,
                                  addressLine2: addr.address_line_2 || '',
                                  city: addr.city,
                                  state: addr.state,
                                  zipCode: addr.postal_code,
                                  isDefault: addr.is_default,
                                })
                                  setIsAddressModalOpen(true)
                                }}
                                className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-bold text-ink transition-colors hover:border-ink"
                              >
                                <Edit3 className="h-3.5 w-3.5" /> Edit
                              </button>
                              {addresses.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAddress(addr.id)}
                                  className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-bold text-ink transition-colors hover:border-rose-300 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-8">
                    <EmptyState
                      title="No Saved Addresses"
                      text="Add your shipping address for fast, 1-click checkout on your next purchases."
                      button="Add Delivery Address"
                      image="home/address-map.webp"
                      ratio="aspect-[760/553]"
                      onClick={openNewAddress}
                    />
                  </div>
                )}
              </div>
            )}

            {/* TAB: SETTINGS VIEW */}
            {activeTab === 'settings' && (
              <div className="space-y-5">
                <TabBanner
                  title="Security & Account"
                  accent="Settings"
                  text="Manage your credentials, password, and profile information."
                  image="home/settings-shield.webp"
                  ratio="aspect-[700/841]"
                />

                <div className="grid gap-5 rounded-3xl border border-border bg-white p-3 shadow-soft sm:p-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] xl:gap-7">
                  <div className="relative flex min-h-[170px] items-center justify-center sm:min-h-[220px] overflow-hidden rounded-2xl bg-[#FFF8E6] xl:min-h-[360px]">
                    <div
                      aria-hidden="true"
                      className="absolute h-64 w-64 rounded-full border-[18px] border-white/60"
                    />
                    <div aria-hidden="true" className="absolute h-48 w-48 rounded-full bg-[#FFF0C7]/70" />
                    <div className="relative aspect-[700/820] w-24 sm:w-36 xl:w-48">
                      <SmartImage
                        src={siteImage('home/settings-lock.webp')}
                        alt=""
                        highRes
                        className="!object-contain drop-shadow-[0_18px_16px_rgba(154,100,0,0.25)]"
                      />
                    </div>
                  </div>

                  <div className="py-1">
                    <h2 className="font-display text-xl font-extrabold text-ink sm:text-3xl">
                      Account &amp; Security
                    </h2>
                    <p className="mt-1 text-sm text-muted">Keep your account secure and up to date.</p>

                    <div className="mt-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-2xl border border-border p-3 sm:gap-4 sm:p-4">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-gold sm:h-14 sm:w-14 sm:rounded-2xl">
                          <Mail className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-0">
                          <p className="text-xs font-extrabold text-muted">Account Email</p>
                          <p className="break-words text-sm font-extrabold text-ink [overflow-wrap:anywhere] sm:text-base">
                            {profile.email || 'user@example.com'}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {initialUser?.emailVerified
                              ? 'Verified account'
                              : 'Email not verified yet'}
                          </p>
                        </div>
                        <span
                          className={`ml-14 flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold sm:ml-0 ${
                            initialUser?.emailVerified
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#FFF0C7] text-gold-dark'
                          }`}
                        >
                          {initialUser?.emailVerified ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                          {initialUser?.emailVerified ? 'Verified' : 'Not verified'}
                        </span>
                      </div>

                      {[
                        [
                          User,
                          'Update Full Name & Phone',
                          'Change your personal details and contact information.',
                          () => {
                            setEditProfileForm({
                              fullName: profile.full_name || '',
                              phone: profile.phone || '',
                            })
                            setIsEditProfileOpen(true)
                          },
                        ],
                        [
                          Lock,
                          'Change Account Password',
                          'Update your password to keep your account secure.',
                          () => setIsChangePasswordOpen(true),
                        ],
                      ].map(([Icon, title, detail, open]) => (
                        <button
                          key={title}
                          type="button"
                          onClick={open}
                          className="group flex w-full items-center gap-3 rounded-2xl border border-border p-3 text-left transition-all hover:border-gold-bright hover:bg-[#FFF8E6] sm:gap-4 sm:p-4"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C7] text-gold transition-colors group-hover:bg-gold group-hover:text-ink sm:h-14 sm:w-14 sm:rounded-2xl">
                            <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-extrabold text-ink sm:text-base">{title}</span>
                            <span className="mt-0.5 block text-xs text-muted sm:text-sm">{detail}</span>
                          </span>
                          <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-ink" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          MODALS & OVERLAYS (All connected to Supabase)
         ══════════════════════════════════════════════════ */}

      {/* 1. EDIT PROFILE MODAL */}
      {isEditProfileOpen && (
        <AccountModal
          title="Edit Profile"
          hint="Keep your name and phone number up to date"
          icon={User}
          onClose={() => setIsEditProfileOpen(false)}
        >
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <FieldBox label="Full Name" icon={User}>
              <input
                type="text"
                required
                autoComplete="name"
                value={editProfileForm.fullName}
                onChange={(e) => setEditProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Your name"
                className={`${FIELD} pl-14`}
              />
            </FieldBox>

            <FieldBox label="Mobile Number" icon={Phone}>
              <input
                type="tel"
                inputMode="numeric"
                pattern={MOBILE_PATTERN}
                title={MOBILE_HINT}
                autoComplete="tel"
                value={typedMobile(editProfileForm.phone)}
                onChange={(e) => setEditProfileForm((p) => ({ ...p, phone: typedMobile(e.target.value) }))}
                placeholder="9876543210"
                className={`${FIELD} pl-14`}
              />
            </FieldBox>

            <FieldBox label="Email Address" note="cannot be changed" icon={Mail}>
              <input
                type="email"
                disabled
                value={profile.email || ''}
                className={`${FIELD} pl-14`}
              />
            </FieldBox>

            <ModalButtons
              busy={isSaving}
              label="Save Changes"
              onCancel={() => setIsEditProfileOpen(false)}
            />
          </form>
        </AccountModal>
      )}

      {/* 3. CHANGE PASSWORD MODAL */}
      {isChangePasswordOpen && (
        <AccountModal
          title="Change Password"
          hint="Use at least 8 characters"
          icon={Lock}
          onClose={() => setIsChangePasswordOpen(false)}
        >
          <form onSubmit={handleChangePassword} className="space-y-4">
            <FieldBox label="New Password" icon={Lock}>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="At least 8 characters"
                className={`${FIELD} pl-14`}
              />
            </FieldBox>

            <FieldBox label="Confirm New Password" icon={Lock}>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                }
                placeholder="Repeat new password"
                className={`${FIELD} pl-14`}
              />
            </FieldBox>

            <ModalButtons
              busy={isSaving}
              label="Update Password"
              onCancel={() => setIsChangePasswordOpen(false)}
            />
          </form>
        </AccountModal>
      )}

      {/* 4. ADD / EDIT ADDRESS MODAL */}
      {isAddressModalOpen && (
        <AccountModal
          title={addressForm.id ? 'Edit Address' : 'Add New Address'}
          hint="Where should we deliver your orders?"
          icon={MapPin}
          onClose={() => setIsAddressModalOpen(false)}
          wide
        >
          <form onSubmit={handleSaveAddress} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldBox label="Recipient Name" icon={User}>
                <input
                  type="text"
                  required
                  value={addressForm.fullName}
                  onChange={(e) => setAddressForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Full name"
                  className={`${FIELD} pl-14`}
                />
              </FieldBox>

              <FieldBox label="Mobile Number" icon={Phone}>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern={MOBILE_PATTERN}
                  title={MOBILE_HINT}
                  required
                  value={typedMobile(addressForm.phone)}
                  onChange={(e) => setAddressForm((p) => ({ ...p, phone: typedMobile(e.target.value) }))}
                  placeholder="9876543210"
                  className={`${FIELD} pl-14`}
                />
              </FieldBox>
            </div>

            <FieldBox label="Street Address / Flat / Building" icon={MapPin}>
              <input
                type="text"
                required
                value={addressForm.street}
                onChange={(e) => setAddressForm((p) => ({ ...p, street: e.target.value }))}
                placeholder="Flat, house no., building, street"
                className={`${FIELD} pl-14`}
              />
            </FieldBox>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <FieldBox label="City">
                <input
                  type="text"
                  required
                  value={addressForm.city}
                  onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="City"
                  className={`${FIELD} pl-4`}
                />
              </FieldBox>
              <FieldBox label="State">
                <input
                  type="text"
                  required
                  value={addressForm.state}
                  onChange={(e) => setAddressForm((p) => ({ ...p, state: e.target.value }))}
                  placeholder="State"
                  className={`${FIELD} pl-4`}
                />
              </FieldBox>
              <div className="col-span-2 sm:col-span-1">
                <FieldBox label="PIN Code">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern={PIN_PATTERN}
                    title={PIN_HINT}
                    required
                    value={typedPin(addressForm.zipCode)}
                    onChange={(e) =>
                      setAddressForm((p) => ({ ...p, zipCode: typedPin(e.target.value) }))
                    }
                    placeholder="400001"
                    className={`${FIELD} pl-4`}
                  />
                </FieldBox>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#FFF8E6] px-4 py-3">
              <input
                type="checkbox"
                checked={addressForm.isDefault}
                onChange={(e) => setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))}
                className="h-4 w-4 cursor-pointer rounded accent-[#FDB714]"
              />
              <span className="text-sm font-bold text-ink">Set as default shipping address</span>
            </label>

            <ModalButtons
              busy={isSaving}
              label="Save Address"
              onCancel={() => setIsAddressModalOpen(false)}
            />
          </form>
        </AccountModal>
      )}

      {/* 5. PRODUCT INFORMATION MODAL (Compact, Responsive, Modern) */}
      {selectedProductItem && (
        <div
          onClick={() => setSelectedProductItem(null)}
          className="fixed inset-0 z-[100000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl sm:rounded-2xl p-5 sm:p-6 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-4 max-h-[90vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-gold bg-amber-50 px-2 py-0.5 rounded-md">
                    Order #{selectedProductItem.order.order_number}
                  </span>
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      selectedProductItem.order.order_status?.toLowerCase() === 'delivered'
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        : 'bg-sky-50 text-[#1F4B86] border border-sky-200'
                    }`}
                  >
                    {selectedProductItem.order.order_status || '—'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-gray-900 pt-1">Product Information</h3>
              </div>

              <button
                onClick={() => setSelectedProductItem(null)}
                aria-label="Close product modal"
                className="text-gray-400 hover:text-gray-900 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Card Overview */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-white overflow-hidden relative shrink-0 border border-gray-200 shadow-2xs flex items-center justify-center">
                {selectedProductItem.item.image_url ? (
                  <Image
                    src={selectedProductItem.item.image_url}
                    alt={selectedProductItem.item.product_name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <Package className="w-8 h-8 text-gray-300" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-sm text-gray-900 line-clamp-2 leading-snug">
                  {selectedProductItem.item.product_name}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-gray-500">
                  <span className="bg-white px-2 py-0.5 rounded-md border border-gray-200 font-medium text-[11px]">
                    Size:{' '}
                    <strong className="text-gray-900">
                      <ColourDot productId={selectedProductItem.item.product_id} variant={selectedProductItem.item.variant_name} />
                      {selectedProductItem.item.variant_name || 'Standard'}
                    </strong>
                  </span>
                  <span className="bg-white px-2 py-0.5 rounded-md border border-gray-200 font-medium text-[11px]">
                    Qty:{' '}
                    <strong className="text-gray-900">{selectedProductItem.item.quantity}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Key Information Grid (Compact) */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-2xl bg-gray-50/70 border border-gray-100">
                <span className="text-[10px] text-gray-400 font-semibold uppercase block">
                  Price per Unit
                </span>
                <span className="font-bold text-gray-900 text-sm">
                  ₹{Number(selectedProductItem.item.price_at_purchase).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-gray-50/70 border border-gray-100">
                <span className="text-[10px] text-gray-400 font-semibold uppercase block">
                  Item Line Total
                </span>
                <span className="font-bold text-gold text-sm">
                  ₹{Number(selectedProductItem.item.line_total).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-gray-50/70 border border-gray-100">
                <span className="text-[10px] text-gray-400 font-semibold uppercase block">
                  Order Date
                </span>
                <span className="font-medium text-gray-800 text-[11px] block truncate">
                  {formatDate(selectedProductItem.order.created_at)}
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-gray-50/70 border border-gray-100">
                <span className="text-[10px] text-gray-400 font-semibold uppercase block">
                  Payment Status
                </span>
                <span className="font-semibold text-emerald-600 text-[11px] capitalize block truncate">
                  {selectedProductItem.order.payment_status || '—'}
                  {selectedProductItem.order.payment_method
                    ? ` (${selectedProductItem.order.payment_method})`
                    : ''}
                </span>
              </div>
            </div>

            {/* Tracking Details if present */}
            {selectedProductItem.order.tracking_number && (
              <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-100 text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-sky-800 font-bold text-[11px]">
                  <Truck className="w-3.5 h-3.5 text-[#2F66AD]" />
                  <span>Shipment Information</span>
                </div>
                <div className="flex items-center justify-between text-gray-700 text-[11px] pt-1">
                  <span>
                    AWB:{' '}
                    <strong className="text-gray-900 font-mono">
                      {selectedProductItem.order.tracking_number}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {/* Action Buttons Row */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  addToCart({
                    id: selectedProductItem.item.product_id || selectedProductItem.item.id,
                    name: selectedProductItem.item.product_name,
                    price: Number(selectedProductItem.item.price_at_purchase) || 0,
                    image_url: selectedProductItem.item.image_url || '',
                    variant_name: selectedProductItem.item.variant_name || 'Standard',
                  })
                  showToast(`Added ${selectedProductItem.item.product_name} to cart!`, 'success')
                  openCart()
                  setSelectedProductItem(null)
                }}
                className="w-full sm:flex-1 py-2.5 px-4 bg-gold text-ink rounded-2xl text-xs font-bold shadow-gold hover:bg-[#E5A100] transition-all flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Buy Again
              </button>

              <Link
                prefetch={false}
                href={`/orders/${selectedProductItem.order.id}`}
                onClick={() => setSelectedProductItem(null)}
                className="w-full sm:flex-1 py-2.5 px-4 border border-gray-200 hover:border-gray-400 text-gray-800 bg-white hover:bg-gray-50 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <Truck className="w-3.5 h-3.5 text-gray-500" />
                Track Order
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
