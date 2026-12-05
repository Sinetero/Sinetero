'use client'

import { formatPrice, roundMoney } from '@/lib/store'
import { absoluteLogoUrl } from '@/lib/brand'

import React, { useState, useEffect, useRef, useTransition } from 'react'
import { clearCheckoutResume, readCheckoutResume, saveCheckoutResume } from '@/lib/checkoutResume'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { validateCoupon } from '@/actions/admin/coupons'
import {
  calculateCheckoutTotals,
  cancelPendingRazorpayOrder,
  processCheckout,
  verifyRazorpayPayment,
} from '@/actions/checkout'
import { getCurrentCustomerProfileForClient, sendEmailOtp, verifyEmailOtp } from '@/actions/auth'
import { useSite } from '@/components/SiteProvider'
import { supportLink } from '@/lib/storeContact'
import {
  Truck,
  Tag,
  CreditCard,
  ShoppingBag,
  ShieldCheck,
  Lock,
  Plus,
  Minus,
  X,
  Loader2,
  ChevronDown,
  Check,
  Banknote,
  PackageSearch,
  Building2,
  HandCoins,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User,
} from 'lucide-react'
import { INDIAN_STATES } from '@/lib/indianStates'
import { useColourSwatches } from '@/lib/useColourSwatches'
import StateSelect from './StateSelect'
import OrderSuccess from '@/components/OrderSuccess'
import {
  MOBILE_HINT,
  MOBILE_PATTERN,
  PIN_HINT,
  PIN_PATTERN,
  typedMobile,
  typedPin,
} from '@/lib/contactFields'
import Image from 'next/image'
import Script from 'next/script'
import Link from 'next/link'

function parseItemVariants(variantName) {
  if (!variantName) return { size: 'Free Size', color: null }

  const trimmed = variantName.trim()
  if (!trimmed || trimmed.toLowerCase() === 'standard') {
    return { size: 'Free Size', color: null }
  }

  const SIZES = [
    'XXS',
    'XS',
    'S',
    'M',
    'L',
    'XL',
    '2XL',
    'XXL',
    '3XL',
    '4XL',
    '2-3Y',
    '4-5Y',
    '6-7Y',
    '8-9Y',
    '10-11Y',
    '12-13Y',
    'FREE SIZE',
    'OVERSIZED',
  ]

  // Case 1: "L / Black" or "L • Black"
  if (trimmed.includes(' / ') || trimmed.includes(' • ')) {
    const parts = trimmed.split(/\s*[\/•]\s*/)
    const part0Upper = parts[0].trim().toUpperCase()
    const part1Upper = (parts[1] || '').trim().toUpperCase()

    if (SIZES.includes(part0Upper)) {
      return { size: part0Upper, color: parts[1]?.trim() || null }
    }
    if (SIZES.includes(part1Upper)) {
      return { size: part1Upper, color: parts[0]?.trim() || null }
    }
    return { size: part0Upper, color: parts[1]?.trim() || null }
  }

  // Case 2: "Black - M" or "Color - Size" or "Size - Color"
  if (trimmed.includes(' - ')) {
    const parts = trimmed.split(' - ')
    const part0Upper = parts[0].trim().toUpperCase()
    const part1Upper = (parts[1] || '').trim().toUpperCase()

    if (SIZES.includes(part1Upper)) {
      return { size: part1Upper, color: parts[0].trim() }
    }
    if (SIZES.includes(part0Upper)) {
      return { size: part0Upper, color: parts[1].trim() }
    }
    return { size: part1Upper, color: parts[0].trim() }
  }

  // Case 3: Exactly a size (e.g. "M", "L", "XL")
  if (SIZES.includes(trimmed.toUpperCase())) {
    return { size: trimmed.toUpperCase(), color: null }
  }

  // Case 4: Starts with size (e.g. "L (Black)")
  const sizeMatch = trimmed.match(/^(XXS|XS|S|M|L|XL|2XL|XXL|3XL|4XL)\b/i)
  if (sizeMatch) {
    const s = sizeMatch[1].toUpperCase()
    const rem = trimmed
      .replace(sizeMatch[0], '')
      .replace(/[()/-]/g, '')
      .trim()
    return { size: s, color: rem || null }
  }

  // Case 5: If it's a color (e.g. "Black", "Acid Wash"), size is Free Size
  return { size: 'Free Size', color: trimmed }
}

const CARD = 'rounded-3xl border border-border bg-white shadow-soft'
const INPUT =
  'h-12 w-full rounded-xl border border-border bg-cream px-4 text-sm font-semibold text-ink transition-colors placeholder:font-medium placeholder:text-muted/70 focus:border-gold-bright focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-bright/30 disabled:cursor-not-allowed disabled:bg-cream-deep disabled:text-muted'
const STEP_BUTTON =
  'flex h-7 w-7 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink hover:text-white'

function Field({ label, icon: Icon, optional, className = '', as: Wrapper = 'label', children }) {
  return (
    <Wrapper className={`block ${className}`}>
      <span className="mb-2 flex items-center gap-2.5 text-sm font-extrabold text-ink">
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
        <span>
          {label}
          {optional ? (
            <span className="ml-1 font-medium text-muted">(optional)</span>
          ) : (
            <span className="ml-1 text-rose-600">*</span>
          )}
        </span>
      </span>
      {children}
    </Wrapper>
  )
}

function StepTitle({ icon: Icon, title, hint }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-ink">
        <Icon className="h-7 w-7" strokeWidth={1.8} />
      </span>
      <div>
        <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">{title}</h2>
        <p className="text-sm text-muted sm:text-base">{hint}</p>
      </div>
    </div>
  )
}

export default function CheckoutForm({
  shipping,
  isLoggedIn,
  coupons = [],
  razorpayEnabled = false,
}) {
  const { cart, cartTotal, clearCart, updateQuantity, removeFromCart } = useCart()
  const site = useSite()
  const colourHex = useColourSwatches(cart)
  const { showToast } = useToast()
  const [pending, startTransition] = useTransition()

  // Mobile Top Accordion State
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false)

  // Shipping Address Form State
  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    alternatePhone: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
  })

  // OTP States for Guest Checkout
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpPending, setOtpPending] = useState(false)
  const [resendTimer, setResendTimer] = useState(60)
  const [otpError, setOtpError] = useState('')

  useEffect(() => {
    let interval
    if (otpSent && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [otpSent, resendTimer])

  useEffect(() => {
    if (otpSent) {
      setResendTimer(60)
    }
  }, [otpSent])

  // Temporarily lower header z-index and freeze scrolling when OTP modal is open
  useEffect(() => {
    const header = document.querySelector('header')
    if (otpSent && !isLoggedIn) {
      if (header) {
        header.style.zIndex = '0'
      }
      document.body.style.overflow = 'hidden'
    } else {
      if (header) {
        header.style.zIndex = ''
      }
      document.body.style.overflow = ''
    }
    return () => {
      if (header) {
        header.style.zIndex = ''
      }
      document.body.style.overflow = ''
    }
  }, [otpSent, isLoggedIn])

  // Coupon State
  const [couponCode, setCouponCode] = useState('')
  const [activeCoupon, setActiveCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [couponSuccess, setCouponSuccess] = useState('')
  const [serverQuote, setServerQuote] = useState(null)
  const [quoteError, setQuoteError] = useState('')

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState(
    razorpayEnabled ? 'Online Payment' : 'Cash on Delivery'
  )
  const isOnline = paymentMethod === 'Online Payment'
  const apiPaymentMethod = isOnline ? 'RAZORPAY' : 'COD'

  // Success Modal State
  const [placedOrder, setPlacedOrder] = useState(null)

  // Prefill from localStorage on mount (Only if logged in)
  useEffect(() => {
    if (typeof window !== 'undefined' && isLoggedIn) {
      const savedData = localStorage.getItem('sinetero-customer-profile')
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData)
          setProfile({
            fullName: parsed.fullName || '',
            email: parsed.email || '',
            phone: parsed.phone || '',
            alternatePhone: parsed.alternatePhone || '',
            street: parsed.street || '',
            city: parsed.city || '',
            state: parsed.state || '',
            zipCode: parsed.zipCode || '',
          })
        } catch (e) {
          console.error(e)
        }
      }
    }
  }, [isLoggedIn])

  // What was typed before being sent to log in. A ref, so it is read only once.
  const resumeRef = useRef(undefined)

  // Load user profile and default address from database if logged in
  useEffect(() => {
    if (isLoggedIn) {
      if (resumeRef.current === undefined) {
        resumeRef.current = readCheckoutResume()
        clearCheckoutResume()
      }
      getCurrentCustomerProfileForClient()
        .then((result) => {
          const account = result.profile
          if (!account) return
          const typed = resumeRef.current
          // Only for the same account the details were typed for.
          if (typed?.email?.trim().toLowerCase() !== account.email?.toLowerCase()) {
            setProfile(account)
            return
          }
          const filled = Object.fromEntries(Object.entries(typed).filter(([, value]) => value))
          setProfile({ ...account, ...filled, email: account.email })
        })
        .catch((err) => console.error('Failed to load profile in checkout:', err))
    }
  }, [isLoggedIn])

  // Calculate checkout details. Server quote wins once available.
  const clientSubtotal = cartTotal
  const clientShippingFee =
    clientSubtotal >= (shipping.free_threshold ?? 1999) ? 0 : (shipping.flat_rate ?? 99)
  const clientCodFee = isOnline ? 0 : (shipping.cod_charge ?? 50)

  let clientDiscount = 0
  if (activeCoupon) {
    if (activeCoupon.type === 'percentage') {
      clientDiscount = roundMoney((clientSubtotal * activeCoupon.value) / 100)
    } else {
      clientDiscount = activeCoupon.value
    }
  }

  const clientOnlineDiscount = isOnline
    ? roundMoney((clientSubtotal * (shipping.online_discount ?? 0)) / 100)
    : 0

  const clientGrandTotal = Math.max(
    0,
    clientSubtotal + clientShippingFee + clientCodFee - clientDiscount - clientOnlineDiscount
  )

  const subtotal = serverQuote?.subtotal ?? clientSubtotal
  const shippingFee = serverQuote?.shipping_cost ?? clientShippingFee
  const codFee = serverQuote?.cod_cost ?? clientCodFee
  const discount = serverQuote?.coupon_discount ?? clientDiscount
  const onlineDiscountAmount = serverQuote?.online_discount_amount ?? clientOnlineDiscount
  const grandTotal = serverQuote?.total_amount ?? clientGrandTotal

  // Threshold & Free Shipping Progress
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const freeThreshold = shipping?.free_threshold ?? 1999
  const amountNeededForFree = Math.max(0, freeThreshold - subtotal)
  const progressToFreeShipping = Math.min(100, Math.round((subtotal / freeThreshold) * 100))

  useEffect(() => {
    let active = true

    const refreshQuote = async () => {
      if (cart.length === 0) {
        setServerQuote(null)
        setQuoteError('')
        return
      }

      const result = await calculateCheckoutTotals(
        cart,
        apiPaymentMethod,
        activeCoupon ? couponCode : undefined
      )
      if (!active) return

      if (result.success === false) {
        setServerQuote(null)
        setQuoteError(result.error || 'Could not calculate checkout total.')
        return
      }

      setQuoteError('')
      setServerQuote({
        subtotal: result.subtotal,
        shipping_cost: result.shipping_cost,
        cod_cost: result.cod_cost,
        coupon_discount: result.coupon_discount,
        online_discount_amount: result.online_discount_amount,
        total_amount: result.total_amount,
      })
    }

    refreshQuote().catch((error) => {
      if (!active) return
      console.error('Failed to calculate server checkout quote:', error)
      setServerQuote(null)
      setQuoteError('Could not calculate checkout total.')
    })

    return () => {
      active = false
    }
  }, [cart, activeCoupon, couponCode, apiPaymentMethod])

  // Handle Coupon Apply
  const handleApplyCoupon = async (code = couponCode) => {
    setCouponError('')
    setCouponSuccess('')
    setCouponCode(code)

    if (!code.trim()) {
      setCouponError('Please enter a coupon code.')
      return
    }

    const res = await validateCoupon(code, subtotal)
    if (!res.success) {
      setCouponError(res.error || 'Invalid coupon code')
      setActiveCoupon(null)
    } else {
      setActiveCoupon(res.coupon)
      setCouponSuccess(
        `Coupon applied! Saved ${
          res.coupon.type === 'percentage' ? `${res.coupon.value}%` : `₹${res.coupon.value}`
        }`
      )
    }
  }

  // Handle Coupon Remove
  const handleRemoveCoupon = () => {
    setActiveCoupon(null)
    setCouponCode('')
    setCouponSuccess('')
    setCouponError('')
  }

  // Opens Razorpay Checkout for an order the server already created. The
  // handler only fires on a successful payment; the server re-verifies the
  // signature, and the Razorpay webhook confirms it again as a backup.
  const openRazorpay = (res) => {
    const Razorpay = window.Razorpay
    if (!Razorpay) {
      showToast('Payment gateway is still loading. Please wait a moment and try again.', 'error')
      return
    }

    const options = {
      key: res.razorpay.keyId,
      amount: res.razorpay.amount,
      currency: res.razorpay.currency,
      name: site.name,
      image: absoluteLogoUrl('logo.png'),
      description: `Order ${res.order_number}`,
      order_id: res.razorpay.orderId,
      prefill: {
        name: res.razorpay.name,
        email: res.razorpay.email,
        contact: res.razorpay.contact,
      },
      theme: { color: '#FDB714' },
      modal: {
        ondismiss: () => {
          showToast('Payment cancelled. You can try again whenever you are ready.', 'info')
          // The pending order was created before the modal opened (Razorpay
          // needs a receipt up front) — clean it up so it doesn't sit in the
          // admin dashboard as an abandoned order. The server independently
          // confirms with Razorpay that nothing was actually paid before
          // touching anything.
          cancelPendingRazorpayOrder(res.orderId, res.razorpay.orderId).catch(() => {})
        },
      },
      handler: async (response) => {
        try {
          const verified = await verifyRazorpayPayment(
            response.razorpay_payment_id,
            response.razorpay_order_id,
            response.razorpay_signature
          )
          if (verified.success === false) {
            showToast(verified.error, 'error')
            return
          }
          // The success page clears the cart and shows the paid order.
          window.location.assign(
            `/checkout/complete?order=${encodeURIComponent(verified.orderNumber)}`
          )
        } catch (e) {
          // The customer has been charged but our confirmation call failed —
          // the webhook will still mark it paid; tell them clearly meanwhile.
          console.error('Failed to verify Razorpay payment:', e)
          showToast(
            `Payment received, but we couldn't confirm it automatically. Please contact support with order ${res.order_number}.`,
            'error'
          )
        }
      },
    }

    try {
      const rzp = new Razorpay(options)
      rzp.on('payment.failed', (failure) => {
        showToast(`Payment failed: ${failure?.error?.description || 'please try again'}`, 'error')
      })
      rzp.open()
    } catch (e) {
      console.error('Failed to open Razorpay checkout:', e)
      showToast('Could not open the payment window. Please refresh and try again.', 'error')
    }
  }

  // Execute checkout and place order
  const executeOrderPlacement = async () => {
    const addressString = `${profile.street}, ${profile.city}, ${profile.state} - ${profile.zipCode}`

    // Save profile to localstorage on order place
    localStorage.setItem('sinetero-customer-profile', JSON.stringify(profile))

    const res = await processCheckout(
      profile,
      cart,
      apiPaymentMethod,
      activeCoupon ? couponCode : undefined
    )

    if (res.success === false) {
      showToast(res.error || 'Failed to place order.', 'error')
    } else if ('isRazorpay' in res && res.isRazorpay) {
      // Cart is cleared on the success page only after payment is verified.
      openRazorpay(res)
    } else {
      setPlacedOrder({
        order_number: res.order_number,
        id: res.orderId,
        total: res.totalAmount,
        items: [...cart],
        shippingAddress: addressString,
      })
      clearCart()
    }
  }

  // Handle Checkout Submit
  const handleSubmit = (e) => {
    e.preventDefault()
    if (cart.length === 0) {
      showToast('Your cart is empty', 'error')
      return
    }

    if (
      !profile.fullName ||
      !profile.email ||
      !profile.phone ||
      !profile.street ||
      !profile.city ||
      !profile.state ||
      !profile.zipCode
    ) {
      showToast('Please fill out all shipping details.', 'error')
      return
    }

    if (!isLoggedIn) {
      if (!otpSent) {
        setOtpPending(true)
        startTransition(async () => {
          const res = await sendEmailOtp(profile.email, 'REGISTER', profile.fullName)
          if (res?.accountExists) {
            // The button stays busy until the login page opens.
            saveCheckoutResume(profile)
            showToast(res.error, 'error')
            setTimeout(() => window.location.assign('/login?redirect=/checkout'), 1500)
            return
          }
          setOtpPending(false)
          if (res?.error) {
            showToast(res.error, 'error')
          } else {
            setOtpSent(true)
            showToast('Verification code sent to ' + profile.email, 'success')
          }
        })
        return
      } else {
        if (!otpCode || otpCode.length !== 6) {
          showToast('Please enter a valid 6-digit verification code.', 'error')
          return
        }
        setOtpPending(true)
        startTransition(async () => {
          const res = await verifyEmailOtp(
            profile.email,
            otpCode,
            'NO_REDIRECT',
            profile.fullName,
            profile.phone
          )
          if (res?.error) {
            setOtpPending(false)
            setOtpError(res.error)
            showToast(res.error, 'error')
          } else if (res?.success) {
            try {
              window.dispatchEvent(new Event('sinetero-login-status-change'))
              await executeOrderPlacement()
              setOtpSent(false)
            } catch (e) {
              showToast(e.message || 'Error processing checkout', 'error')
            } finally {
              setOtpPending(false)
            }
          } else {
            setOtpPending(false)
          }
        })
        return
      }
    }

    startTransition(async () => {
      await executeOrderPlacement()
    })
  }

  // Format Whatsapp Link for Success Modal
  const getWhatsappLink = () => {
    if (!placedOrder) return ''
    const itemsText = placedOrder.items.map((i) => `- ${i.name} (x${i.quantity})`).join('\n')
    const message = `Hi SINETERO!\n\nI just placed an order:\nOrder Number: *${placedOrder.order_number}*\nItems:\n${itemsText}\nTotal Amount: *₹${placedOrder.total.toLocaleString(
      'en-IN'
    )}*\nPayment Method: *${paymentMethod}*\n\nShipping Address: ${
      placedOrder.shippingAddress
    }\n\nPlease confirm my order. Thank you!`
    return supportLink(site, message)
  }

  // Reusable Items List Component
  const renderCartItems = () => {
    if (cart.length === 0) {
      return (
        <div className="px-4 py-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0C7] text-gold">
            <ShoppingBag className="h-6 w-6" />
          </span>
          <p className="mt-3 font-bold text-ink">Your cart is empty</p>
          <p className="mt-1 text-sm text-muted">Add items from the shop to checkout.</p>
          <Link
            prefetch={false}
            href="/shop"
            className="mt-4 inline-flex rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gold hover:text-ink"
          >
            Browse Shop
          </Link>
        </div>
      )
    }

    return (
      <ul className="divide-y divide-border">
        {cart.map((item) => {
          const { size, color } = parseItemVariants(item.variant_name)
          // The colour has its own tag, so it is not repeated in the name.
          const title = color ? item.name.replace(` (${color})`, '') : item.name
          return (
            <li key={item.cartItemId} className="flex gap-4 py-3.5 first:pt-0 last:pb-0">
              <div className="relative h-[88px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-cream-deep">
                <Image
                  src={item.image_url || '/images/fallback.svg'}
                  alt={item.name}
                  fill
                  sizes="90px"
                  className="object-cover object-top"
                />
              </div>

              <div className="min-w-0 flex-1">
                <Link
                  prefetch={false}
                  href={`/shop/${item.id}`}
                  className="line-clamp-2 text-sm font-extrabold leading-snug text-ink hover:text-gold sm:text-base"
                >
                  {title}
                </Link>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {item.variant_id ? (
                    <span className="rounded-full bg-ink px-3 py-0.5 text-[11px] font-bold uppercase text-white">
                      <span className="sr-only">Size </span>
                      {size}
                    </span>
                  ) : (
                    <Link
                      prefetch={false}
                      href={`/shop/${item.id}`}
                      className="rounded-full border border-dashed border-gold bg-[#FFF0C7] px-2.5 py-0.5 text-[11px] font-bold text-gold-dark"
                    >
                      Size not selected · Choose
                    </Link>
                  )}
                  {color && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-deep py-0.5 pl-1 pr-3 text-[11px] font-bold text-ink">
                      {colourHex(item.id, color) ? (
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: colourHex(item.id, color) }}
                        />
                      ) : (
                        <span className="w-1.5" />
                      )}
                      {color}
                    </span>
                  )}
                </div>

                <div className="mt-2 inline-flex items-center rounded-full border border-border p-0.5">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                    className={STEP_BUTTON}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 select-none text-center text-sm font-extrabold text-ink">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                    className={STEP_BUTTON}
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end justify-between py-1">
                <span className="text-sm font-extrabold text-ink sm:text-base">
                  {formatPrice(item.price * item.quantity)}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.cartItemId)}
                  className="flex items-center gap-1.5 text-xs font-bold text-ink/70 transition-colors hover:text-rose-600 sm:text-sm"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    )
  }

  const renderShippingProgress = () => {
    if (cart.length === 0) return null
    const unlocked = amountNeededForFree === 0

    return (
      <div
        className={`flex items-center gap-3 rounded-2xl p-3.5 ${
          unlocked ? 'bg-emerald-50' : 'bg-[#FFF7E1]'
        }`}
      >
        <Truck
          className={`h-9 w-9 shrink-0 ${unlocked ? 'text-emerald-600' : 'text-gold'}`}
          strokeWidth={1.8}
        />
        <div className="min-w-0 flex-1">
          {unlocked ? (
            <p className="text-sm font-extrabold text-emerald-700">
              You have unlocked free shipping!
            </p>
          ) : (
            <p className="text-sm text-ink">
              Add <strong>{formatPrice(amountNeededForFree)}</strong> more for{' '}
              <strong className="text-gold">free shipping</strong>
            </p>
          )}
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                unlocked ? 'bg-emerald-600' : 'bg-gold'
              }`}
              style={{ width: `${progressToFreeShipping}%` }}
            />
          </div>
        </div>
        {unlocked && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check className="h-4 w-4" strokeWidth={3.5} />
          </span>
        )}
      </div>
    )
  }

  // Coupons the dashboard marked to be suggested here
  const renderCouponSuggestions = () => {
    if (coupons.length === 0 || cart.length === 0) return null

    return (
      <div className="space-y-2 pt-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-muted">
          Available coupons
        </p>
        <ul className="max-h-[216px] space-y-2 overflow-y-auto">
          {coupons.map((coupon) => {
            const shortBy = Math.max(0, coupon.min_purchase - subtotal)
            const offer =
              coupon.type === 'percentage'
                ? `${coupon.value}% off${
                    coupon.max_discount ? ` up to ${formatPrice(coupon.max_discount)}` : ''
                  }`
                : `${formatPrice(coupon.value)} off`
            return (
              <li
                key={coupon.code}
                className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-gold-bright bg-[#FFF7E1] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="break-all text-sm font-extrabold uppercase tracking-wider text-ink">
                    {coupon.code}
                  </p>
                  <p className="text-xs text-muted">
                    {offer}
                    {coupon.min_purchase > 0 && ` on orders of ${formatPrice(coupon.min_purchase)}`}
                  </p>
                  {shortBy > 0 && (
                    <p className="text-xs font-semibold text-ink">
                      Add {formatPrice(shortBy)} more to use this
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyCoupon(coupon.code)}
                  disabled={shortBy > 0}
                  aria-label={`Apply coupon ${coupon.code}`}
                  className="shrink-0 rounded-xl bg-ink px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-gold hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Apply
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    )
  }

  // Reusable Coupon Section
  const renderCouponSection = () => {
    return (
      <div className="space-y-2">
        {activeCoupon ? (
          <div className="flex items-center justify-between rounded-2xl border border-dashed border-emerald-400 bg-emerald-50 p-3">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <div>
                <p className="text-sm font-extrabold uppercase tracking-wider text-emerald-900">
                  {activeCoupon.code}
                </p>
                <p className="text-xs text-emerald-700">
                  {activeCoupon.type === 'percentage'
                    ? `${activeCoupon.value}% off applied`
                    : `${formatPrice(activeCoupon.value)} off applied`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="rounded-full p-1.5 text-emerald-700 transition-colors hover:bg-white hover:text-rose-600"
              aria-label="Remove coupon"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl border border-border bg-cream px-4 focus-within:border-gold-bright focus-within:bg-white">
                <Tag className="h-5 w-5 shrink-0 text-ink/60" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleApplyCoupon()
                  }
                }}
                aria-label="Coupon code"
                placeholder="Enter coupon code"
                className="min-w-0 flex-1 border-0 bg-transparent text-sm font-bold uppercase tracking-wider text-ink placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-muted focus:outline-none"
              />
              </div>
              <button
                type="button"
                onClick={() => handleApplyCoupon()}
                disabled={!couponCode.trim()}
                className="h-12 shrink-0 rounded-xl bg-ink px-7 text-sm font-extrabold text-white transition-colors hover:bg-gold hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
              >
                Apply
              </button>
            </div>
            {couponError && (
              <p role="alert" className="px-2 text-xs font-semibold text-rose-600">
                {couponError}
              </p>
            )}
            {couponSuccess && (
              <p role="status" className="px-2 text-xs font-semibold text-emerald-600">
                {couponSuccess}
              </p>
            )}
            {renderCouponSuggestions()}
          </>
        )}
      </div>
    )
  }

  // Reusable Price Breakdown
  const renderPriceBreakdown = () => {
    return (
      <dl className="space-y-2 text-sm sm:text-base">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-bold text-ink">{formatPrice(subtotal)}</dd>
        </div>

        <div className="flex justify-between">
          <dt className="text-muted">Shipping</dt>
          <dd className={`font-bold ${shippingFee === 0 ? 'text-emerald-600' : 'text-ink'}`}>
            {shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}
          </dd>
        </div>

        {!isOnline && (
          <div className="flex justify-between">
            <dt className="text-muted">Cash on delivery fee</dt>
            <dd className="font-bold text-ink">{formatPrice(codFee)}</dd>
          </div>
        )}

        {isOnline && onlineDiscountAmount > 0 && (
          <div className="flex justify-between text-emerald-600">
            <dt>Online payment discount</dt>
            <dd className="font-bold">-{formatPrice(onlineDiscountAmount)}</dd>
          </div>
        )}

        {discount > 0 && (
          <div className="flex justify-between text-emerald-600">
            <dt>Coupon discount {activeCoupon?.code ? `(${activeCoupon.code})` : ''}</dt>
            <dd className="font-bold">-{formatPrice(discount)}</dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
          <dt>
            <span className="block font-display text-lg font-extrabold text-ink">Grand Total</span>
            <span className="text-xs text-muted">
              Inclusive of all taxes & delivery charges
            </span>
          </dt>
          <dd className="font-display text-3xl font-extrabold leading-none text-ink">
            {formatPrice(grandTotal)}
          </dd>
        </div>
      </dl>
    )
  }

  // Success Confirmation Screen
  if (placedOrder) {
    return (
      <OrderSuccess
        title={['Order Placed', 'Successfully!']}
        message="Thank you for shopping with SINETERO. We have received your order and it is being processed."
        orderNumber={placedOrder.order_number}
        total={formatPrice(placedOrder.total)}
        payment={paymentMethod}
        address={placedOrder.shippingAddress}
        contact={{
          href: getWhatsappLink(),
          label: site.whatsapp ? 'Confirm via WhatsApp' : 'Contact Us',
        }}
      />
    )
  }

  const field = (key) => ({
    value: profile[key],
    onChange: (e) => setProfile({ ...profile, [key]: e.target.value }),
  })

  const savedState = profile.state || ''
  const stateValue =
    INDIAN_STATES.find((name) => name.toLowerCase() === savedState.trim().toLowerCase()) ||
    savedState

  const paymentOptions = [
    razorpayEnabled && {
      value: 'Online Payment',
      Icon: CreditCard,
      title: 'Pay Online (Cards and more)',
      detail: 'Secure payment via Razorpay. No COD fee.',
      tag: (shipping.online_discount ?? 0) > 0 ? `${shipping.online_discount}% off` : null,
    },
    {
      value: 'Cash on Delivery',
      Icon: HandCoins,
      title: 'Cash on Delivery',
      detail: 'Pay when your order arrives at your doorstep.',
      tag: Number(shipping.cod_charge) > 0 ? `+ ${formatPrice(shipping.cod_charge)}` : null,
    },
  ].filter(Boolean)

  return (
    <>
      {razorpayEnabled && (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      )}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Phones and tablets: items fold away at the top */}
        <div className={`${CARD} overflow-hidden lg:hidden`}>
          <button
            type="button"
            onClick={() => setMobileSummaryOpen(!mobileSummaryOpen)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            aria-expanded={mobileSummaryOpen}
          >
            <span className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold text-ink">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <span>
                <span className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                  {mobileSummaryOpen ? 'Hide items' : 'Show items'}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${mobileSummaryOpen ? 'rotate-180' : ''}`}
                  />
                </span>
                <span className="text-xs text-muted">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
                </span>
              </span>
            </span>
            <span className="font-display text-lg font-extrabold text-ink">
              {formatPrice(grandTotal)}
            </span>
          </button>

          {mobileSummaryOpen && (
            <div className="animate-fade-in space-y-4 border-t border-border p-4">
              {renderShippingProgress()}
              {renderCartItems()}
            </div>
          )}
        </div>

        {/* Delivery details and payment */}
        <div className="space-y-5 lg:col-span-7">
          <section className={`${CARD} p-5 sm:p-7`}>
            <StepTitle
              icon={Truck}
              title="1. Delivery Details"
              hint="Where should we deliver your order?"
            />

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Field label="Full name" icon={User}>
                <input
                  type="text"
                  required
                  maxLength={50}
                  autoComplete="name"
                  {...field('fullName')}
                  placeholder="Your full name"
                  className={INPUT}
                />
              </Field>

              <Field label="Email address" icon={Mail}>
                <input
                  type="email"
                  required
                  disabled={isLoggedIn}
                  autoComplete="email"
                  {...field('email')}
                  placeholder="name@example.com"
                  className={INPUT}
                />
              </Field>

              <Field label="Mobile number" icon={Phone}>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern={MOBILE_PATTERN}
                  title={MOBILE_HINT}
                  required
                  autoComplete="tel"
                  value={typedMobile(profile.phone)}
                  onChange={(e) => setProfile({ ...profile, phone: typedMobile(e.target.value) })}
                  placeholder="9876543210"
                  className={INPUT}
                />
              </Field>

              <Field label="Alternate mobile" icon={Phone} optional>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern={MOBILE_PATTERN}
                  title={MOBILE_HINT}
                  value={typedMobile(profile.alternatePhone)}
                  onChange={(e) =>
                    setProfile({ ...profile, alternatePhone: typedMobile(e.target.value) })
                  }
                  placeholder="9876543210"
                  className={INPUT}
                />
              </Field>

              <Field label="Street address" icon={MapPin} className="md:col-span-2">
                <input
                  type="text"
                  required
                  maxLength={150}
                  autoComplete="street-address"
                  {...field('street')}
                  placeholder="Flat, house no., building, street"
                  className={INPUT}
                />
              </Field>

              <div className="grid grid-cols-2 gap-4 md:col-span-2 md:grid-cols-3">
                <Field label="City" icon={Building2}>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    autoComplete="address-level2"
                    {...field('city')}
                    placeholder="Mumbai"
                    className={INPUT}
                  />
                </Field>
                <Field label="State" icon={MapPin} as="div">
                  <StateSelect
                    value={stateValue}
                    // A saved address may hold a spelling that is not listed.
                    options={
                      stateValue && !INDIAN_STATES.includes(stateValue)
                        ? [stateValue, ...INDIAN_STATES]
                        : INDIAN_STATES
                    }
                    onChange={(state) => setProfile({ ...profile, state })}
                    className={INPUT}
                  />
                </Field>
                <Field label="PIN code" icon={Mail} className="col-span-2 md:col-span-1">
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    pattern={PIN_PATTERN}
                    title={PIN_HINT}
                    autoComplete="postal-code"
                    value={typedPin(profile.zipCode)}
                    onChange={(e) => setProfile({ ...profile, zipCode: typedPin(e.target.value) })}
                    placeholder="400001"
                    className={INPUT}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className={`${CARD} p-5 sm:p-7`}>
            <StepTitle
              icon={CreditCard}
              title="2. Payment Method"
              hint="Choose how you would like to pay."
            />

            <div className="mt-5 grid gap-3">
              {paymentOptions.map(({ value, Icon, title, detail, tag }) => {
                const selected = paymentMethod === value
                return (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-colors sm:gap-5 sm:p-5 ${
                      selected
                        ? 'border-gold-bright bg-[#FFF3D1]'
                        : 'border-border hover:border-gold-bright'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={selected}
                      onChange={() => setPaymentMethod(value)}
                      className="peer sr-only"
                    />
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-bright ${
                        selected ? 'border-ink bg-white' : 'border-border bg-white'
                      }`}
                    >
                      {selected && <span className="h-3 w-3 rounded-full bg-ink" />}
                    </span>
                    <Icon className="h-9 w-9 shrink-0 text-ink" strokeWidth={1.5} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-3">
                        <span className="font-display text-base font-extrabold text-ink sm:text-xl">
                          {title}
                        </span>
                        {tag && (
                          <span className="rounded-full bg-gold px-3 py-0.5 text-xs font-extrabold text-ink">
                            {tag}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted sm:text-sm">{detail}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </section>
        </div>

        {/* Order summary */}
        <aside className="lg:sticky lg:top-[calc(96px+var(--announcement-h,0px))] lg:col-span-5 lg:self-start">
          <div className={`${CARD} overflow-hidden`}>
            <div className="flex items-center justify-between bg-ink px-5 py-4 text-white sm:px-7">
              <h2 className="flex items-center gap-3 font-display text-lg font-extrabold sm:text-xl">
                <ShoppingBag className="h-6 w-6 text-gold-bright" strokeWidth={2} />
                Order Summary
              </h2>
              <span className="rounded-full bg-gold px-4 py-1.5 text-xs font-extrabold text-ink">
                {totalItemCount} {totalItemCount === 1 ? 'Item' : 'Items'}
              </span>
            </div>

            <div className="space-y-5 p-5 sm:p-7">
              <div className="hidden space-y-5 lg:block">
                {renderShippingProgress()}
                <div className="max-h-[320px] overflow-y-auto pr-1">{renderCartItems()}</div>
              </div>

              {renderCouponSection()}
              {renderPriceBreakdown()}

              {quoteError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600"
                >
                  {quoteError}
                </p>
              )}

              <button
                type="submit"
                disabled={pending || otpPending || !!quoteError || cart.length === 0}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-gold px-6 py-4 text-base font-extrabold text-ink shadow-gold transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-gold disabled:hover:text-ink sm:text-lg"
              >
                {pending || otpPending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Lock className="h-5 w-5" />
                    {isLoggedIn
                      ? `${isOnline ? 'Pay Now' : 'Place Order'} • ${formatPrice(grandTotal)}`
                      : otpSent
                        ? 'Confirm OTP & Place Order'
                        : 'Verify Email & Place Order'}
                  </>
                )}
              </button>

              <ul className="grid grid-cols-3 divide-x divide-border text-center">
                {[
                  [ShieldCheck, 'Secure Checkout'],
                  [PackageSearch, 'Order Tracking'],
                  [
                    razorpayEnabled ? CreditCard : Banknote,
                    razorpayEnabled ? 'Online or COD' : 'COD Available',
                  ],
                ].map(([Icon, label]) => (
                  <li key={label} className="flex flex-col items-center gap-2 px-1">
                    <Icon className="h-6 w-6 text-gold" strokeWidth={1.8} />
                    <span className="text-xs font-bold leading-tight text-ink">{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </form>

      {/* OTP verification for guests */}
      {!isLoggedIn && otpSent && (
        <div className="fixed inset-0 z-[9999] flex animate-fade-in items-center justify-center bg-ink/85 p-4 backdrop-blur-md">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Verify your email"
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white text-center shadow-2xl"
          >
            <div className="bg-ink px-6 py-7 text-white">
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="absolute right-4 top-4 rounded-full bg-white/10 p-2 transition-colors hover:bg-gold hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink">
                <Lock className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-2xl font-extrabold">Verify your email</h3>
              <p className="mt-2 text-sm text-white/75">
                We sent a 6-digit code to{' '}
                <strong className="break-all text-white">{profile.email}</strong>. Enter it below to
                confirm your order.
              </p>
            </div>

            <div className="space-y-4 p-6">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => {
                  setOtpCode(e.target.value.replace(/\D/g, ''))
                  setOtpError('')
                }}
                aria-label="Verification code"
                placeholder="123456"
                className="w-full rounded-2xl border-2 border-border bg-cream px-4 py-3.5 text-center font-display text-2xl font-extrabold tracking-[0.5em] text-ink focus:border-ink focus:outline-none"
              />

              {otpError && (
                <p role="alert" className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-600">
                  {otpError}
                </p>
              )}

              <div className="text-xs">
                {resendTimer > 0 ? (
                  <span className="text-muted">
                    Resend code in <strong className="text-ink">{resendTimer}s</strong>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      setOtpPending(true)
                      const res = await sendEmailOtp(profile.email, 'REGISTER', profile.fullName)
                      setOtpPending(false)
                      if (res?.error) {
                        showToast(res.error, 'error')
                      } else {
                        setResendTimer(60)
                        showToast('Verification code resent successfully.', 'success')
                      }
                    }}
                    className="font-bold text-gold hover:underline"
                  >
                    Resend verification code
                  </button>
                )}
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="flex-1 rounded-full border border-border py-3.5 text-sm font-bold text-ink transition-colors hover:border-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={otpPending || otpCode.length !== 6}
                  onClick={() => {
                    setOtpPending(true)
                    startTransition(async () => {
                      const res = await verifyEmailOtp(
                        profile.email,
                        otpCode,
                        'NO_REDIRECT',
                        profile.fullName,
                        profile.phone
                      )
                      if (res?.error) {
                        setOtpPending(false)
                        setOtpError(res.error)
                        showToast(res.error, 'error')
                      } else if (res?.success) {
                        try {
                          window.dispatchEvent(new Event('sinetero-login-status-change'))
                          await executeOrderPlacement()
                          setOtpSent(false)
                        } catch (e) {
                          showToast(e.message || 'Error processing checkout', 'error')
                        } finally {
                          setOtpPending(false)
                        }
                      } else {
                        setOtpPending(false)
                      }
                    })
                  }}
                  className="flex flex-1 items-center justify-center rounded-full bg-gold py-3.5 text-sm font-extrabold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {otpPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
