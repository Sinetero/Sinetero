// Orders point at rows in `addresses`, so a row an order uses is never changed
// or removed. It is archived (hidden from the customer) and, for an edit, a new
// row takes its place. Server only: pass the admin client.

const CONTENT = [
  'full_name',
  'phone',
  'alternate_phone',
  'address_line_1',
  'address_line_2',
  'city',
  'state',
  'postal_code',
  'country',
]

async function usedByOrders(db, addressId) {
  const { count, error } = await db
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('address_id', addressId)
  if (error) throw new Error(error.message)
  return count > 0
}

async function updateRow(db, addressId, values) {
  const { error } = await db.from('addresses').update(values).eq('id', addressId)
  if (error) throw new Error(error.message)
}

// `current` is the whole saved row, already checked to belong to the customer.
// Returns the id that now holds the address.
export async function saveAddressChange(db, current, fields) {
  const changed = CONTENT.some(
    (key) => key in fields && (current[key] ?? null) !== (fields[key] ?? null)
  )
  if (!changed || !(await usedByOrders(db, current.id))) {
    await updateRow(db, current.id, fields)
    return current.id
  }

  const kept = { ...current }
  delete kept.id
  delete kept.created_at
  delete kept.updated_at
  const { data: created, error } = await db
    .from('addresses')
    .insert({ ...kept, ...fields, is_archived: false })
    .select('id')
    .single()
  if (error) throw new Error(error.message)

  await updateRow(db, current.id, { is_archived: true, is_default: false })
  return created.id
}

export async function removeSavedAddress(db, current) {
  if (await usedByOrders(db, current.id)) {
    await updateRow(db, current.id, { is_archived: true, is_default: false })
    return
  }
  const { error } = await db.from('addresses').delete().eq('id', current.id)
  if (error) throw new Error(error.message)
}
