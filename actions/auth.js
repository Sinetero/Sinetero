'use server'

import crypto from 'crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isDemoMode } from '@/lib/supabase/config'
import { sendOtpEmail, sendPasswordResetEmail, sendWelcomeEmail } from '@/lib/email'
import { isValidEmail, safeRedirectPath } from '@/lib/validation'
import { MOBILE_HINT, isMobile, normalizeMobile } from '@/lib/contactFields'

const MIN_PASSWORD_LENGTH = 8
const OTP_TTL_MS = 10 * 60 * 1000
const RESET_TTL_MS = 30 * 60 * 1000
const MAX_OTP_ATTEMPTS = 5
const RESEND_COOLDOWN_MS = 60 * 1000
const MAX_CODES_PER_HOUR = 5

const DEMO_ERROR = 'Demo mode: connect Supabase (see README) to enable accounts.'

const clean = (value, max = 200) => String(value ?? '').trim().slice(0, max)
const cleanEmail = (value) => clean(value, 254).toLowerCase()

// Codes and reset tokens are stored hashed, so a database leak can't replay them.
function hashSecret(value) {
  return crypto
    .createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || '')
    .update(value)
    .digest('hex')
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  return left.length === right.length && crypto.timingSafeEqual(left, right)
}

async function findProfileByEmail(admin, email) {
  // eq, never ilike: % and _ in user input must not act as wildcards.
  const { data, error } = await admin
    .from('profiles')
    .select('id, email, full_name, role, is_active')
    .eq('email', email)
    .maybeSingle()
  if (error) throw error
  return data
}

async function isRateLimited(admin, email, purpose) {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { data, error } = await admin
    .from('email_otps')
    .select('created_at')
    .eq('email', email)
    .eq('purpose', purpose)
    .gte('created_at', hourAgo)
    .order('created_at', { ascending: false })
  if (error) throw error

  if (!data?.length) return false
  if (data.length >= MAX_CODES_PER_HOUR) return true
  return Date.now() - new Date(data[0].created_at).getTime() < RESEND_COOLDOWN_MS
}

async function removeStaleCodes(admin) {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  await admin.from('email_otps').delete().lt('created_at', dayAgo)
}

// Until email is set up, accounts may be created without the emailed code. It
// switches itself off as soon as BREVO_API_KEY is added, and on a live site it
// stays off unless ALLOW_UNVERIFIED_SIGNUP=true is set on purpose.
function unverifiedSignupAllowed() {
  if (process.env.BREVO_API_KEY) return false
  return (
    process.env.NODE_ENV !== 'production' || process.env.ALLOW_UNVERIFIED_SIGNUP === 'true'
  )
}

// Sign up with no email code. Returns { needsOtp: true } when the code is required.
// There is deliberately no such shortcut for signing in to an existing account.
export async function registerWithoutOtp(fullName, email, phone, password) {
  if (isDemoMode) return { error: DEMO_ERROR }
  if (!unverifiedSignupAllowed()) return { needsOtp: true }

  const name = clean(fullName, 80)
  const address = cleanEmail(email)
  const mobile = normalizeMobile(clean(phone, 20))
  const phoneValue = mobile || null
  const secret = String(password || '')
  const exists = { error: 'An account with this email already exists. Please log in.' }

  if (!name) return { error: 'Please enter your full name.' }
  if (mobile && !isMobile(mobile)) return { error: `${MOBILE_HINT}.` }
  if (!isValidEmail(address)) return { error: 'Please enter a valid email address.' }
  if (secret.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }
  }
  // Nobody may claim the store's admin address through this form.
  if (address === cleanEmail(process.env.ADMIN_EMAIL)) return exists

  try {
    const admin = createAdminClient()
    if (await findProfileByEmail(admin, address)) return exists

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: address,
      password: secret,
      email_confirm: true,
      user_metadata: { full_name: name, phone: phoneValue || '' },
    })
    if (createError) {
      if (createError.code === 'email_exists') return exists
      throw createError
    }

    const { error: profileError } = await admin.from('profiles').upsert({
      id: created.user.id,
      email: address,
      full_name: name,
      phone: phoneValue,
      role: 'customer',
    })
    if (profileError) throw profileError

    const supabase = await createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: address,
      password: secret,
    })
    if (signInError) throw signInError

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    console.error('Sign up error:', e)
    return { error: 'Could not create the account. Please try again.' }
  }
}

export async function loginWithCredentials(identifier, password) {
  if (isDemoMode) return { error: DEMO_ERROR }

  let email = cleanEmail(identifier)
  if (!email || !password) return { error: 'Email and password are required' }

  const invalid = { error: 'Invalid email or password. Please try again.' }

  try {
    const admin = createAdminClient()

    // Phone number instead of email: resolve it to the account's email.
    if (!email.includes('@')) {
      const digits = email.replace(/\D/g, '')
      if (digits.length < 7 || digits.length > 15) return invalid
      const { data: profile } = await admin
        .from('profiles')
        .select('email')
        .in('phone', [
          digits,
          `+${digits}`,
          normalizeMobile(digits),
          `+91${normalizeMobile(digits)}`,
          `91${normalizeMobile(digits)}`,
        ])
        .limit(1)
        .maybeSingle()
      if (!profile?.email) return invalid
      email = profile.email
    }

    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: String(password),
    })
    if (error || !data?.user) return invalid

    const profile = await findProfileByEmail(admin, email)
    if (profile?.is_active === false) {
      await supabase.auth.signOut()
      return { error: 'This account has been disabled. Please contact support.' }
    }

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    console.error('Login error:', e)
    return { error: 'Login failed. Please try again.' }
  }
}

export async function sendEmailOtp(email, mode, fullName) {
  if (isDemoMode) return { error: DEMO_ERROR }

  const address = cleanEmail(email)
  if (!isValidEmail(address)) return { error: 'Please enter a valid email address.' }
  const isRegister = mode === 'REGISTER'

  try {
    const admin = createAdminClient()
    const profile = await findProfileByEmail(admin, address)

    if (isRegister && profile) {
      // The flag lets checkout send the customer to the login page.
      return { error: 'An account with this email already exists. Please log in.', accountExists: true }
    }
    // Same answer whether or not the account exists, and no code for admins:
    // admins sign in with a password on /admin/login only.
    if (!isRegister && (!profile || profile.role === 'admin' || profile.is_active === false)) {
      return { success: true }
    }

    if (await isRateLimited(admin, address, 'otp')) {
      return { error: 'Too many requests. Please wait a minute and try again.' }
    }

    await removeStaleCodes(admin)

    const otp = String(crypto.randomInt(100000, 1000000))
    const name = clean(fullName, 80) || null
    const { error: dbError } = await admin.from('email_otps').insert({
      email: address,
      otp: hashSecret(`otp:${address}:${otp}`),
      purpose: 'otp',
      full_name: name,
      expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(),
    })
    if (dbError) throw dbError

    await sendOtpEmail({ toEmail: address, otp, mode: isRegister ? 'REGISTER' : 'LOGIN', name })
    return { success: true }
  } catch (e) {
    console.error('OTP send error:', e)
    return { error: 'Failed to send the verification code. Please try again.' }
  }
}

export async function verifyEmailOtp(email, otp, redirectTo, fullName, phone, password) {
  if (isDemoMode) return { error: DEMO_ERROR }

  const address = cleanEmail(email)
  const code = clean(otp, 6)
  if (!isValidEmail(address) || !/^\d{6}$/.test(code)) {
    return { error: 'Please enter the 6-digit code sent to your email.' }
  }
  if (password && String(password).length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }
  }

  // Checked before the code is used up.
  const mobile = normalizeMobile(clean(phone, 20))
  if (mobile && !isMobile(mobile)) return { error: `${MOBILE_HINT}.` }

  const invalid = { error: 'Invalid or expired code. Please request a new one.' }

  try {
    const admin = createAdminClient()

    const { data: record, error: fetchError } = await admin
      .from('email_otps')
      .select('id, otp, attempts, full_name')
      .eq('email', address)
      .eq('purpose', 'otp')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (fetchError) throw fetchError
    if (!record || record.attempts >= MAX_OTP_ATTEMPTS) return invalid

    // Claim an attempt before comparing, so parallel guesses can't skip the limit.
    const { data: claimed } = await admin
      .from('email_otps')
      .update({ attempts: record.attempts + 1 })
      .eq('id', record.id)
      .eq('attempts', record.attempts)
      .select('id')
    if (!claimed?.length) return invalid

    if (!safeEqual(record.otp, hashSecret(`otp:${address}:${code}`))) return invalid

    // Single use.
    const { data: consumed } = await admin.from('email_otps').delete().eq('id', record.id).select('id')
    if (!consumed?.length) return invalid

    let profile = await findProfileByEmail(admin, address)
    if (profile && (profile.role === 'admin' || profile.is_active === false)) return invalid

    if (!profile) {
      const name = clean(fullName, 80) || record.full_name || 'Customer'
      const phoneValue = mobile || null
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: address,
        password: password ? String(password) : undefined,
        email_confirm: true,
        user_metadata: { full_name: name, phone: phoneValue || '' },
      })
      if (createError) throw createError

      const { error: profileError } = await admin.from('profiles').upsert({
        id: created.user.id,
        email: address,
        full_name: name,
        phone: phoneValue,
        role: 'customer',
      })
      if (profileError) throw profileError

      sendWelcomeEmail({ toEmail: address, fullName: name }).catch((err) =>
        console.error('Welcome email error:', err)
      )
    }

    // Remember that this address was proven with a code (shown on the account page).
    const owner = await findProfileByEmail(admin, address)
    if (owner?.id) {
      const { error: markError } = await admin.auth.admin.updateUserById(owner.id, {
        app_metadata: { email_code_verified: true },
      })
      if (markError) console.error('Could not mark the email as verified:', markError)
    }

    // Email ownership is proven, so open a normal Supabase session.
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: address,
    })
    if (linkError) throw linkError

    const supabase = await createClient()
    const { error: sessionError } = await supabase.auth.verifyOtp({
      type: 'email',
      token_hash: link.properties.hashed_token,
    })
    if (sessionError) throw sessionError
  } catch (e) {
    console.error('OTP verify error:', e)
    return { error: 'Verification failed. Please try again.' }
  }

  revalidatePath('/', 'layout')
  if (redirectTo === 'NO_REDIRECT') return { success: true }
  redirect(safeRedirectPath(redirectTo, '/profile'))
}

export async function sendPasswordReset(email) {
  if (isDemoMode) return { error: DEMO_ERROR }

  const address = cleanEmail(email)
  if (!isValidEmail(address)) return { error: 'Please enter a valid email address.' }

  // Always answer "success" so nobody can probe which emails are registered.
  try {
    const admin = createAdminClient()
    const profile = await findProfileByEmail(admin, address)
    if (!profile || (await isRateLimited(admin, address, 'reset'))) return { success: true }

    await removeStaleCodes(admin)

    const token = crypto.randomBytes(32).toString('hex')
    const { error: dbError } = await admin.from('email_otps').insert({
      email: address,
      otp: hashSecret(`reset:${token}`),
      purpose: 'reset',
      full_name: profile.full_name,
      expires_at: new Date(Date.now() + RESET_TTL_MS).toISOString(),
    })
    if (dbError) throw dbError

    // Built from server config, never from the request's Host header.
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
    await sendPasswordResetEmail({
      toEmail: address,
      resetUrl: `${siteUrl}/reset-password?token=${token}`,
      name: profile.full_name,
    })
  } catch (e) {
    console.error('Password reset error:', e)
  }
  return { success: true }
}

export async function resetPasswordWithToken(token, newPassword) {
  if (isDemoMode) return { error: DEMO_ERROR }

  const value = clean(token, 128)
  const invalid = { error: 'This reset link is invalid or has expired. Please request a new one.' }
  if (!/^[a-f0-9]{64}$/.test(value)) return invalid
  if (!newPassword || String(newPassword).length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }
  }

  try {
    const admin = createAdminClient()

    // Deleting and returning the row in one step makes the link single use.
    const { data: rows, error } = await admin
      .from('email_otps')
      .delete()
      .eq('otp', hashSecret(`reset:${value}`))
      .eq('purpose', 'reset')
      .gt('expires_at', new Date().toISOString())
      .select('email')
    if (error) throw error
    if (!rows?.length) return invalid

    const profile = await findProfileByEmail(admin, rows[0].email)
    if (!profile) return invalid

    const { error: updateError } = await admin.auth.admin.updateUserById(profile.id, {
      password: String(newPassword),
    })
    if (updateError) throw updateError

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    console.error('Password update error:', e)
    return { error: 'Failed to reset password. Please try again.' }
  }
}

export async function adminLogin(_prevState, formData) {
  if (isDemoMode) {
    if (process.env.NODE_ENV === 'production') return { error: DEMO_ERROR }
    redirect('/admin')
  }

  const email = cleanEmail(formData.get('email'))
  const password = String(formData.get('password') || '')
  if (!email || !password) return { error: 'Email and password are required' }

  const invalid = { error: 'Invalid credentials or no admin access.' }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error || !data?.user) return invalid

    const admin = createAdminClient()
    const { data: profile } = await admin
      .from('profiles')
      .select('role, is_active')
      .eq('id', data.user.id)
      .maybeSingle()

    if (profile?.role !== 'admin' || profile.is_active === false) {
      await supabase.auth.signOut()
      return invalid
    }
  } catch (e) {
    console.error('Admin login error:', e)
    return { error: 'Login failed. Please try again.' }
  }

  revalidatePath('/admin', 'layout')
  redirect('/admin')
}

async function signOutQuietly() {
  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
  } catch (err) {
    console.error('Sign out error:', err)
  }
}

export async function logout() {
  await signOutQuietly()
  redirect('/login')
}

export async function logoutForClient() {
  await signOutQuietly()
  return { success: true }
}

export async function getCurrentUserForClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { user: null }

  const { data: profile } = await createAdminClient()
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle()

  return {
    user: {
      id: user.id,
      email: user.email || null,
      full_name: profile?.full_name || user.user_metadata?.full_name || null,
      role: profile?.role || 'customer',
    },
  }
}

export async function getCurrentCustomerProfileForClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { profile: null }

  const admin = createAdminClient()
  const { data: profileData } = await admin
    .from('profiles')
    .select('full_name, email, phone')
    .eq('id', user.id)
    .maybeSingle()

  const { data: address } = await admin
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_archived', false)
    .order('is_default', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    profile: {
      fullName: profileData?.full_name || user.user_metadata?.full_name || '',
      email: profileData?.email || user.email || '',
      phone: address?.phone || profileData?.phone || '',
      alternatePhone: address?.alternate_phone || '',
      street: address?.address_line_1 || '',
      city: address?.city || '',
      state: address?.state || '',
      zipCode: address?.postal_code || '',
    },
  }
}
