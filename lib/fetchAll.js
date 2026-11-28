// The database returns at most this many rows at a time.
const PAGE = 1000

// Reads every row. `makeQuery` must build a new query with a stable order.
export async function fetchAll(makeQuery) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await makeQuery().range(from, from + PAGE - 1)
    if (error) return { data: null, error }
    rows.push(...data)
    if (data.length < PAGE) return { data: rows, error: null }
  }
}
