'use client'

import React, { useState, useEffect } from 'react'
import {
  loginWithCredentials,
  sendPasswordReset,
  sendEmailOtp,
  verifyEmailOtp,
  registerWithoutOtp,
} from '@/actions/auth'
import { saveRememberChoice } from '@/lib/rememberMe'
import { readCheckoutResume } from '@/lib/checkoutResume'
import { safeRedirectPath } from '@/lib/validation'
import { MOBILE_HINT, MOBILE_PATTERN, typedMobile } from '@/lib/contactFields'
import {
  User,
  UsersRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  KeyRound,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Check,
} from 'lucide-react'

export default function AuthForm({ redirectTo, initialError, initialSuccess }) {
  // Tab state
  const [tab, setTab] = useState('LOGIN')
  const [view, setView] = useState('DEFAULT')

  // Password Login & Registration fields
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [registerPhone, setRegisterPhone] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [agreeTerms, setAgreeTerms] = useState(true)

  // Forgot Password / OTP states
  const [forgotEmail, setForgotEmail] = useState('')
  const [otpIdentifier, setOtpIdentifier] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpModeType, setOtpModeType] = useState('LOGIN')
  const [resendTimer, setResendTimer] = useState(0)
  // Feedback states
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState(initialError || '')
  const [success, setSuccess] = useState(initialSuccess || '')

  // Sent here from checkout: fill in the email they typed there.
  useEffect(() => {
    if (redirectTo !== '/checkout') return
    const email = readCheckoutResume()?.email?.trim().toLowerCase()
    if (!email) return
    setIdentifier(email)
    setOtpIdentifier(email)
    setSuccess(
      'You already have an account. Log in to finish your order. No password? Use Sign in with Email OTP.'
    )
  }, [redirectTo])

  // Resend countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return
    const timer = setInterval(() => setResendTimer((prev) => prev - 1), 1000)
    return () => clearInterval(timer)
  }, [resendTimer])

  // Reset errors when switching tab or view
  const switchTab = (nextTab) => {
    setTab(nextTab)
    setView('DEFAULT')
    setOtpSent(false)
    setOtpCode('')
    setOtpModeType(nextTab)
    setError('')
    setSuccess('')
  }

  // Handle standard Login (Email or Username + Password)
  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!identifier.trim()) {
      setError('Please enter your email or username.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setIsBusy(true)
    saveRememberChoice(rememberMe)
    try {
      const res = await loginWithCredentials(identifier.trim(), password)
      if (res?.error) {
        setError(res.error)
        setIsBusy(false)
        return
      }

      setSuccess('Logged in successfully! Redirecting...')
      if (typeof window !== 'undefined') {
        window.location.assign(safeRedirectPath(redirectTo, '/profile'))
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.')
      setIsBusy(false)
    }
  }

  // Handle Forgot Password
  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    setIsBusy(true)
    try {
      const res = await sendPasswordReset(forgotEmail.trim())
      if (res?.error) {
        setError(res.error)
      } else {
        setSuccess('Password reset link sent to your email. Check your inbox!')
      }
    } catch (err) {
      setError(err?.message || 'Unable to send reset link.')
    } finally {
      setIsBusy(false)
    }
  }

  // Handle Registration with Email OTP (Saves OTP in Supabase email_otps table & sends Brevo email)
  const handleRegisterWithOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!fullName.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (!identifier.trim() || !identifier.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password || password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (!agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.')
      return
    }

    setIsBusy(true)
    try {
      const emailVal = identifier.trim().toLowerCase()

      saveRememberChoice(rememberMe)
      const direct = await registerWithoutOtp(
        fullName.trim(),
        emailVal,
        registerPhone.trim(),
        password
      )
      if (!direct?.needsOtp) {
        if (direct?.error) {
          setError(direct.error)
          return
        }
        setSuccess('Account created! Redirecting...')
        window.location.assign(safeRedirectPath(redirectTo, '/profile'))
        return
      }

      const res = await sendEmailOtp(emailVal, 'REGISTER', fullName.trim())
      if (res?.error) {
        setError(res.error)
        setIsBusy(false)
        return
      }

      setOtpModeType('REGISTER')
      setOtpIdentifier(emailVal)
      setOtpSent(true)
      setResendTimer(60)
      setView('OTP_MODE')
      setSuccess(`Verification code sent to ${emailVal}! Enter the 6-digit code below.`)
    } catch (err) {
      setError(err?.message || 'Failed to send OTP verification code.')
    } finally {
      setIsBusy(false)
    }
  }

  // Handle OTP Send (for users who prefer OTP)
  const handleSendOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const val = otpIdentifier.trim()
    if (!val) {
      setError('Please enter your email address.')
      return
    }

    if (!val.includes('@')) {
      setError('Please enter a valid email address to receive OTP code.')
      return
    }

    setIsBusy(true)
    try {
      const emailVal = val.toLowerCase()
      const res = await sendEmailOtp(emailVal, otpModeType, fullName.trim() || undefined)
      if (res?.error) {
        setError(res.error)
      } else {
        setOtpSent(true)
        setResendTimer(60)
        setSuccess(`Verification code sent to ${val}`)
      }
    } catch (err) {
      setError(err?.message || 'Failed to send OTP code.')
    } finally {
      setIsBusy(false)
    }
  }

  // Handle OTP Verification (Validates against Supabase email_otps table)
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter a valid 6-digit code.')
      return
    }

    setIsBusy(true)
    saveRememberChoice(rememberMe)
    try {
      const val = otpIdentifier.trim().toLowerCase()
      // This form does the redirect itself. A redirect from the server action
      // would reject here and show "NEXT_REDIRECT" as an error.
      const res = await verifyEmailOtp(
        val,
        otpCode,
        'NO_REDIRECT',
        fullName.trim() || undefined,
        registerPhone.trim() || undefined,
        password || undefined
      )
      if (res?.error) {
        setError(res.error)
        setIsBusy(false)
        return
      }
      setSuccess('Account verified successfully! Redirecting...')
      if (typeof window !== 'undefined') {
        window.location.assign(safeRedirectPath(redirectTo, '/profile'))
      }
    } catch (err) {
      setError(err?.message || 'Verification failed. Please check the code.')
      setIsBusy(false)
    }
  }

  return (
    <div className="auth-card relative z-10 flex w-full flex-col justify-center rounded-[28px] border border-border bg-white p-5 lg:rounded-[36px] shadow-[0_24px_60px_-18px_rgba(11,23,39,0.22)] sm:p-9 lg:px-14">
      {/* Top Segmented Tab Switch (Login / Register) */}
      <div className="mb-5 grid shrink-0 grid-cols-2 gap-1.5 rounded-2xl bg-cream-deep p-1.5">
        <button
          type="button"
          onClick={() => switchTab('LOGIN')}
          className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-extrabold sm:text-base transition-all duration-200 cursor-pointer ${
            tab === 'LOGIN' && view === 'DEFAULT'
              ? 'bg-gold text-ink shadow-gold'
              : 'text-ink/70 hover:text-ink'
          }`}
        >
          <User className="h-5 w-5" />
          <span>Login</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('REGISTER')}
          className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-extrabold sm:text-base transition-all duration-200 cursor-pointer ${
            tab === 'REGISTER' && view === 'DEFAULT'
              ? 'bg-gold text-ink shadow-gold'
              : 'text-ink/70 hover:text-ink'
          }`}
        >
          <UsersRound className="h-5 w-5" />
          <span>Register</span>
        </button>
      </div>

      {/* Heading & Subtitle */}
      <div className="mb-3.5">
        {view === 'FORGOT_PASSWORD' ? (
          <>
            <h1 className="text-center font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
              Reset Password
            </h1>
            <p className="mx-auto mt-1 max-w-md text-center text-sm text-muted">
              Enter your email address to receive password reset instructions.
            </p>
          </>
        ) : view === 'OTP_MODE' ? (
          <>
            <h1 className="text-center font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
              {otpModeType === 'REGISTER' ? 'Verify Your Email' : 'OTP Verification'}
            </h1>
            <p className="mx-auto mt-1 max-w-md text-center text-sm text-muted">
              {otpModeType === 'REGISTER'
                ? 'Enter the 6-digit verification code sent to your email.'
                : 'Sign in securely with a one-time passcode sent to your email.'}
            </p>
          </>
        ) : tab === 'LOGIN' ? (
          <>
            <h1 className="text-center font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
              Welcome Back
            </h1>
            <p className="mx-auto mt-1 max-w-md text-center text-sm text-muted">
              Log in to your SINETERO account and continue your streetwear journey.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-center font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
              Create Account
            </h1>
            <p className="mx-auto mt-1 max-w-md text-center text-sm text-muted">
              Join SINETERO and shop faster next time.
            </p>
          </>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs sm:text-sm text-rose-700 animate-slide-in">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="leading-snug">{error}</p>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs sm:text-sm text-emerald-800 animate-slide-in">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="leading-snug">{success}</p>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. LOGIN FORM (Exact same design as user's screenshot)    */}
      {/* ======================================================== */}
      {view === 'DEFAULT' && tab === 'LOGIN' && (
        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label
              htmlFor="login_identifier"
              className="block text-sm font-extrabold text-ink mb-1.5"
            >
              Email or Username
            </label>
            <div className="relative group">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="login_identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter your email or username"
                className="h-[54px] w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login_password"
              className="block text-sm font-extrabold text-ink mb-1.5"
            >
              Password
            </label>
            <div className="relative group">
              <Lock className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="login_password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-[54px] w-full pl-[58px] pr-14 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-cream-deep hover:text-ink focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Remember me & Forgot Password */}
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer select-none items-center gap-2.5">
              <span className="relative flex h-5 w-5 shrink-0">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border-2 border-ink/25 bg-white transition-colors checked:border-gold-bright checked:bg-gold"
                />
                <Check
                  aria-hidden="true"
                  strokeWidth={3.5}
                  className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-ink opacity-0 peer-checked:opacity-100"
                />
              </span>
              <span className="text-sm font-semibold text-ink">Remember me</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setView('FORGOT_PASSWORD')
                setForgotEmail(identifier.includes('@') ? identifier : '')
                setError('')
                setSuccess('')
              }}
              className="text-sm font-extrabold text-[#9A6400] hover:text-[#7A4F00] transition-colors cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          {/* Primary Login Button */}
          <button
            type="submit"
            disabled={isBusy}
            className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gold text-base font-extrabold text-ink shadow-gold transition-all hover:bg-[#E5A100] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Logging in...</span>
              </>
            ) : (
              <>
                <span>Login</span>
              </>
            )}
          </button>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="rounded-full bg-cream-deep px-4 py-1 font-bold uppercase tracking-widest text-muted">Or</span>
            </div>
          </div>

          {/* Prominent OTP Login Button */}
          <button
            type="button"
            onClick={() => {
              setOtpModeType('LOGIN')
              setOtpIdentifier(identifier)
              setOtpSent(false)
              setOtpCode('')
              setView('OTP_MODE')
              setError('')
              setSuccess('')
            }}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border border-ink/20 bg-white text-sm font-extrabold text-ink transition-all hover:border-ink hover:bg-ink hover:text-white active:scale-[0.99]"
          >
            <Mail className="h-5 w-5" />
            <span>Sign in with Email OTP</span>
          </button>

          {/* Bottom Prompt */}
          <div className="text-center text-sm font-medium text-muted">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => switchTab('REGISTER')}
              className="inline-flex cursor-pointer items-center gap-1 font-extrabold text-gold transition-colors hover:text-gold-dark"
            >
              <span>Register Now</span>
            </button>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* 2. REGISTER FORM                                         */}
      {/* ======================================================== */}
      {view === 'DEFAULT' && tab === 'REGISTER' && (
        <form onSubmit={handleRegisterWithOtp} className="space-y-3">
          <div>
            <label
              htmlFor="reg_name"
              className="block text-sm font-extrabold text-ink mb-1"
            >
              Full Name
            </label>
            <div className="relative group">
              <User className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="reg_name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="h-12 w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg_email"
              className="block text-sm font-extrabold text-ink mb-1"
            >
              Email Address
            </label>
            <div className="relative group">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="reg_email"
                type="email"
                required
                autoComplete="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com"
                className="h-12 w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg_phone"
              className="block text-sm font-extrabold text-ink mb-1"
            >
              Mobile Number <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <div className="relative group">
              <Phone className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="reg_phone"
                type="tel"
                inputMode="numeric"
                pattern={MOBILE_PATTERN}
                title={MOBILE_HINT}
                autoComplete="tel"
                value={registerPhone}
                onChange={(e) => setRegisterPhone(typedMobile(e.target.value))}
                placeholder="10 digit mobile number"
                className="h-12 w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg_password"
              className="block text-sm font-extrabold text-ink mb-1"
            >
              Password
            </label>
            <div className="relative group">
              <Lock className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="reg_password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className="h-12 w-full pl-[58px] pr-14 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-cream-deep hover:text-ink focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="flex cursor-pointer select-none items-center gap-2.5">
              <span className="relative flex h-5 w-5 shrink-0">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border-2 border-ink/25 bg-white transition-colors checked:border-gold-bright checked:bg-gold"
                />
                <Check
                  aria-hidden="true"
                  strokeWidth={3.5}
                  className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-ink opacity-0 peer-checked:opacity-100"
                />
              </span>
              <span className="text-sm leading-snug text-muted">
                I agree to the{' '}
                <a href="/policies/terms" className="font-bold text-gold hover:underline">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="/policies/privacy" className="font-bold text-gold hover:underline">
                  Privacy Policy
                </a>
                .
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gold text-base font-extrabold text-ink shadow-gold transition-all hover:bg-[#E5A100] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create Account</span>
              </>
            )}
          </button>

          <div className="text-center text-sm font-medium text-muted">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => switchTab('LOGIN')}
              className="inline-flex cursor-pointer items-center gap-1 font-extrabold text-gold transition-colors hover:text-gold-dark"
            >
              <span>Login</span>
            </button>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* 3. FORGOT PASSWORD VIEW                                  */}
      {/* ======================================================== */}
      {view === 'FORGOT_PASSWORD' && (
        <form onSubmit={handleForgotPassword} className="space-y-3">
          <div>
            <label
              htmlFor="forgot_email"
              className="block text-sm font-extrabold text-ink mb-1.5"
            >
              Registered Email Address
            </label>
            <div className="relative group">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
              <input
                id="forgot_email"
                type="email"
                required
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter your registered email"
                className="h-12 w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gold text-base font-extrabold text-ink shadow-gold transition-all hover:bg-[#E5A100] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Sending link...</span>
              </>
            ) : (
              <>
                <span>Send Reset Link</span>
              </>
            )}
          </button>

          <div className="text-center pt-3">
            <button
              type="button"
              onClick={() => {
                setView('DEFAULT')
                setError('')
                setSuccess('')
              }}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#9A6400] hover:text-[#7A4F00] transition-colors cursor-pointer"
            >
              <span>Back to Login</span>
            </button>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* 4. OTP LOGIN / VERIFICATION VIEW                         */}
      {/* ======================================================== */}
      {view === 'OTP_MODE' && (
        <div className="space-y-3">
          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div>
                <label
                  htmlFor="otp_id"
                  className="block text-sm font-extrabold text-ink mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
                  <input
                    id="otp_id"
                    type="email"
                    required
                    value={otpIdentifier}
                    onChange={(e) => setOtpIdentifier(e.target.value)}
                    placeholder="you@example.com"
                    className="h-12 w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-sm font-semibold text-ink placeholder:font-normal placeholder:text-muted/80 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gold text-base font-extrabold text-ink shadow-gold transition-all hover:bg-[#E5A100] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                  </>
                )}
              </button>

              <div className="text-center pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setView('DEFAULT')
                    setOtpSent(false)
                    setError('')
                    setSuccess('')
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#9A6400] hover:text-[#7A4F00] transition-colors cursor-pointer"
                >
                  <span>
                    {otpModeType === 'REGISTER'
                      ? 'Back to Registration Form'
                      : 'Back to Password Login'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="otp_code_input"
                    className="block text-sm font-extrabold text-ink"
                  >
                    Enter 6-Digit Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false)
                      setOtpCode('')
                      setError('')
                      setSuccess('')
                    }}
                    className="text-xs font-semibold text-[#9A6400] hover:underline cursor-pointer"
                  >
                    Change recipient
                  </button>
                </div>
                <div className="relative group">
                  <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg bg-cream-deep p-2 text-ink transition-colors group-focus-within:bg-ink group-focus-within:text-gold-bright" />
                  <input
                    id="otp_code_input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="h-12 w-full pl-[58px] pr-4 rounded-xl border border-ink/10 bg-white shadow-[0_3px_10px_-6px_rgba(11,23,39,0.22)] text-center text-lg tracking-[0.3em] font-bold text-[#0B1727] placeholder:text-gray-300 hover:border-ink/25 focus:outline-none focus:border-gold-bright focus:bg-white focus:ring-4 focus:ring-gold-bright/20 transition-all font-sans"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gold text-base font-extrabold text-ink shadow-gold transition-all hover:bg-[#E5A100] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {otpModeType === 'REGISTER' ? 'Verify & Activate Account' : 'Verify & Login'}
                    </span>
                  </>
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isBusy || resendTimer > 0}
                  className="text-xs font-semibold text-gray-500 hover:text-[#9A6400] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend code'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
