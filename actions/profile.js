'use server'

import { STORE } from '@/lib/store'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import {
  MOBILE_HINT,
  PIN_HINT,
  isMobile,
  isPin,
  normalizeMobile,
  normalizePin,
} from '@/lib/contactFields'
import { removeSavedAddress, saveAddressChange } from '@/lib/savedAddresses'

// Tidies the numbers a customer sends. Whatever is filled in must be complete.
function checkContact(input) {
  const phone = normalizeMobile(input?.phone)
  const alternatePhone = normalizeMobile(input?.alternatePhone)
  const zipCode = normalizePin(input?.zipCode)
  if ((phone && !isMobile(phone)) || (alternatePhone && !isMobile(alternatePhone))) {
    return { error: `${MOBILE_HINT}.` }
  }
  if (zipCode && !isPin(zipCode)) return { error: `${PIN_HINT}.` }
  return { fields: { phone, alternatePhone, zipCode } }
}

export async function updateProfile(formData) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized' }
  }
  const adminSupabase = createAdminClient()

  const fullName = formData.get('full_name')?.toString()
  const phone = normalizeMobile(formData.get('phone')?.toString())

  if (!fullName) {
    return { success: false, error: 'Full Name is required' }
  }
  if (phone && !isMobile(phone)) {
    return { success: false, error: `${MOBILE_HINT}.` }
  }

  const { error } = await adminSupabase
    .from('profiles')
    .update({
      full_name: fullName,
      phone: phone || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (error) {
    return { success: false, error: error.message }
  }

  try {
    await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        phone: phone || null,
      },
    })
  } catch (e) {
    // metadata update best effort
  }

  revalidatePath('/profile')
  revalidatePath('/account')

  return { success: true }
}

export async function updateCustomerBasicProfile(data) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  const dataCheck = checkContact(data)
  if (dataCheck.error) return { success: false, error: dataCheck.error }
  data = { ...data, ...dataCheck.fields }

  const trimmedName = data.fullName.trim()
  if (!trimmedName) {
    return { success: false, error: 'Full Name is required.' }
  }

  const adminSupabase = createAdminClient()

  // 1. Update profiles table
  const { error: profileError } = await adminSupabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email || '',
      full_name: trimmedName,
      phone: data.phone?.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  )

  if (profileError) {
    return { success: false, error: 'Failed to update profile: ' + profileError.message }
  }

  // 2. Update auth user metadata
  try {
    await supabase.auth.updateUser({
      data: {
        full_name: trimmedName,
        phone: data.phone?.trim() || null,
      },
    })
  } catch (e) {
    // Ignore if auth metadata update fails
  }

  revalidatePath('/profile')
  return { success: true }
}

export async function updateCustomerFullProfile(data) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  const dataCheck = checkContact(data)
  if (dataCheck.error) return { success: false, error: dataCheck.error }
  data = { ...data, ...dataCheck.fields }
  const adminSupabase = createAdminClient()

  // 1. Update profiles table
  const { error: profileError } = await adminSupabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email || '',
      full_name: data.fullName.trim(),
      phone: data.phone?.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  )

  if (profileError) {
    return { success: false, error: 'Failed to update profile: ' + profileError.message }
  }

  // Also sync user metadata
  try {
    await supabase.auth.updateUser({
      data: {
        full_name: data.fullName.trim(),
        phone: data.phone?.trim() || null,
      },
    })
  } catch (e) {
    // Ignore metadata sync error
  }

  // 2. Create or update default address
  const { data: existingAddress } = await adminSupabase
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_archived', false)
    .order('is_default', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existingAddress) {
    try {
      await saveAddressChange(adminSupabase, existingAddress, {
        full_name: data.fullName.trim(),
        phone: data.phone.trim(),
        alternate_phone: data.alternatePhone?.trim() || null,
        address_line_1: data.street.trim(),
        city: data.city.trim(),
        state: data.state.trim(),
        postal_code: data.zipCode.trim(),
        updated_at: new Date().toISOString(),
      })
    } catch (e) {
      console.error('Profile address update failed:', e)
      return { success: false, error: 'Failed to update address. Please try again.' }
    }
  } else if (data.street && data.city) {
    const { error: addressError } = await adminSupabase.from('addresses').insert({
      user_id: user.id,
      full_name: data.fullName.trim(),
      phone: data.phone.trim(),
      alternate_phone: data.alternatePhone?.trim() || null,
      address_line_1: data.street.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      postal_code: data.zipCode.trim(),
      country: STORE.country,
      is_default: true,
    })

    if (addressError) {
      return { success: false, error: 'Failed to save address: ' + addressError.message }
    }
  }

  revalidatePath('/profile')
  return { success: true }
}

export async function updateCustomerPassword(password) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  if (!password || password.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters long.' }
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true }
}

export async function updateCustomerAvatar(avatarUrl) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  const adminSupabase = createAdminClient()

  // 1. Direct update in Supabase profiles table
  const { error: profileError } = await adminSupabase
    .from('profiles')
    .update({
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (profileError) {
    console.error('Failed to update avatar in profiles table:', profileError)
  }

  // 2. Direct update in Supabase Auth user metadata
  try {
    await supabase.auth.updateUser({
      data: { avatar_url: avatarUrl },
    })
  } catch (e) {
    console.error('Failed to update avatar in auth metadata:', e)
  }

  revalidatePath('/profile')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function saveCustomerAddress(address) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  const addressCheck = checkContact(address)
  if (addressCheck.error) return { success: false, error: addressCheck.error }
  address = { ...address, ...addressCheck.fields }

  if (
    !address.fullName?.trim() ||
    !address.phone?.trim() ||
    !address.street?.trim() ||
    !address.city?.trim() ||
    !address.zipCode?.trim()
  ) {
    return { success: false, error: 'Please fill in all required address fields.' }
  }

  const adminSupabase = createAdminClient()

  if (address.isDefault) {
    await adminSupabase.from('addresses').update({ is_default: false }).eq('user_id', user.id)
  }

  let savedId = ''
  if (address.id) {
    const { data: current } = await adminSupabase
      .from('addresses')
      .select('*')
      .eq('id', address.id)
      .eq('user_id', user.id)
      .eq('is_archived', false)
      .maybeSingle()
    if (!current) return { success: false, error: 'Address not found. Please refresh the page.' }

    try {
      savedId = await saveAddressChange(adminSupabase, current, {
        full_name: address.fullName.trim(),
        phone: address.phone.trim(),
        alternate_phone: address.alternatePhone?.trim() || null,
        address_line_1: address.street.trim(),
        address_line_2: address.addressLine2?.trim() || null,
        city: address.city.trim(),
        state: address.state.trim(),
        postal_code: address.zipCode.trim(),
        is_default: !!address.isDefault,
        updated_at: new Date().toISOString(),
      })
    } catch (e) {
      console.error('Address update failed:', e)
      return { success: false, error: 'Failed to save address. Please try again.' }
    }
  } else {
    let finalIsDefault = address.isDefault
    if (finalIsDefault === undefined) {
      const { count } = await adminSupabase
        .from('addresses')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_archived', false)
      finalIsDefault = count === 0
    }

    const { data: created, error } = await adminSupabase
      .from('addresses')
      .insert({
        user_id: user.id,
        full_name: address.fullName.trim(),
        phone: address.phone.trim(),
        alternate_phone: address.alternatePhone?.trim() || null,
        address_line_1: address.street.trim(),
        address_line_2: address.addressLine2?.trim() || null,
        city: address.city.trim(),
        state: address.state.trim(),
        postal_code: address.zipCode.trim(),
        country: STORE.country,
        is_default: !!finalIsDefault,
      })
      .select('id')
      .single()

    if (error) return { success: false, error: error.message }
    savedId = created.id
  }

  revalidatePath('/profile')
  return { success: true, id: savedId }
}


export async function deleteCustomerAddress(addressId) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  const adminSupabase = createAdminClient()
  const { data: current } = await adminSupabase
    .from('addresses')
    .select('id')
    .eq('id', addressId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!current) return { success: false, error: 'Address not found. Please refresh the page.' }

  try {
    await removeSavedAddress(adminSupabase, current)
  } catch (e) {
    console.error('Address delete failed:', e)
    return { success: false, error: 'Failed to delete address. Please try again.' }
  }
  revalidatePath('/profile')
  return { success: true }
}

export async function setDefaultCustomerAddress(addressId) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized. Please log in.' }
  }

  const adminSupabase = createAdminClient()
  await adminSupabase.from('addresses').update({ is_default: false }).eq('user_id', user.id)

  const { error } = await adminSupabase
    .from('addresses')
    .update({ is_default: true, updated_at: new Date().toISOString() })
    .eq('id', addressId)
    .eq('user_id', user.id)
    .eq('is_archived', false)

  if (error) return { success: false, error: error.message }
  revalidatePath('/profile')
  return { success: true }
}

export async function getLiveCustomerData() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Unauthorized' }
  }

  const adminSupabase = createAdminClient()

  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  const { data: addresses } = await adminSupabase
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_archived', false)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  const { data: orders } = await adminSupabase
    .from('orders')
    .select(
      `
      *,
      order_items (
        id,
        product_id,
        variant_id,
        product_name,
        variant_name,
        price_at_purchase,
        quantity,
        line_total
      )
    `
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
    },
    profile,
    addresses: addresses || [],
    orders: orders || [],
  }
}
