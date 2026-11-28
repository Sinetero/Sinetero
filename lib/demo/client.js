// A tiny read-only stand-in for the Supabase client, used in demo mode.
// It supports the query chains the app uses and rejects every write.
import { DEMO_TABLES } from './data'

const DEMO_ERROR = {
  code: 'DEMO_MODE',
  message: 'Demo mode: connect Supabase (see README) to save changes.',
}

const asTime = (value) => (value === null || value === undefined ? '' : value)

class DemoQuery {
  constructor(table) {
    this.rows = DEMO_TABLES[table] || []
    this.filters = []
    this.sorts = []
    this.max = null
    this.offset = 0
    this.mode = 'many'
    this.write = false
    this.options = {}
  }

  select(_columns, options = {}) {
    this.options = options
    return this
  }

  insert() {
    this.write = true
    return this
  }
  update() {
    return this.insert()
  }
  upsert() {
    return this.insert()
  }
  delete() {
    return this.insert()
  }

  where(test) {
    this.filters.push(test)
    return this
  }
  eq(column, value) {
    return this.where((row) => row[column] === value)
  }
  neq(column, value) {
    return this.where((row) => row[column] !== value)
  }
  is(column, value) {
    return this.where((row) => (row[column] ?? null) === value)
  }
  in(column, values) {
    return this.where((row) => values.includes(row[column]))
  }
  gt(column, value) {
    return this.where((row) => row[column] > value)
  }
  gte(column, value) {
    return this.where((row) => row[column] >= value)
  }
  lt(column, value) {
    return this.where((row) => row[column] < value)
  }
  lte(column, value) {
    return this.where((row) => row[column] <= value)
  }
  ilike(column, pattern) {
    const needle = String(pattern).replace(/%/g, '').toLowerCase()
    return this.where((row) =>
      String(row[column] || '')
        .toLowerCase()
        .includes(needle)
    )
  }
  like(column, pattern) {
    return this.ilike(column, pattern)
  }
  not() {
    return this
  }
  contains() {
    return this
  }
  // Only simple "column.eq.value" lists are needed.
  or(expression) {
    const tests = String(expression)
      .split(',')
      .map((part) => part.split('.'))
      .filter(([, operator]) => operator === 'eq')
    if (!tests.length) return this
    return this.where((row) =>
      tests.some(([column, , ...value]) => String(row[column]) === value.join('.'))
    )
  }

  order(column, { ascending = true } = {}) {
    this.sorts.push([column, ascending ? 1 : -1])
    return this
  }
  limit(count) {
    this.max = count
    return this
  }
  range(from, to) {
    this.offset = from
    this.max = to - from + 1
    return this
  }
  single() {
    this.mode = 'single'
    return this
  }
  maybeSingle() {
    this.mode = 'maybe'
    return this
  }
  abortSignal() {
    return this
  }
  returns() {
    return this
  }

  run() {
    if (this.write) return { data: null, error: DEMO_ERROR, count: null }

    let rows = this.rows.filter((row) => this.filters.every((test) => test(row)))
    if (this.sorts.length) {
      rows = [...rows].sort((a, b) => {
        for (const [column, direction] of this.sorts) {
          const left = asTime(a[column])
          const right = asTime(b[column])
          if (left < right) return -direction
          if (left > right) return direction
        }
        return 0
      })
    }
    const count = rows.length
    rows = rows.slice(this.offset, this.max === null ? undefined : this.offset + this.max)
    // Copies, so callers can't mutate the sample data.
    const data = JSON.parse(JSON.stringify(rows))

    if (this.options.head) return { data: null, error: null, count }
    if (this.mode === 'many') return { data, error: null, count }
    if (data.length) return { data: data[0], error: null, count }
    return {
      data: null,
      error: this.mode === 'single' ? { code: 'PGRST116', message: 'No rows found' } : null,
      count,
    }
  }

  then(resolve, reject) {
    return Promise.resolve(this.run()).then(resolve, reject)
  }
}

export function createDemoClient() {
  const rejected = async () => ({ data: { user: null, session: null }, error: DEMO_ERROR })

  return {
    from: (table) => new DemoQuery(table),
    rpc: async () => ({ data: null, error: DEMO_ERROR }),
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
      signInWithPassword: rejected,
      signInWithOAuth: rejected,
      signUp: rejected,
      updateUser: rejected,
      verifyOtp: rejected,
      exchangeCodeForSession: rejected,
      admin: {
        listUsers: async () => ({ data: { users: [] }, error: null }),
        createUser: rejected,
        updateUserById: rejected,
        deleteUser: rejected,
        generateLink: rejected,
      },
    },
  }
}
