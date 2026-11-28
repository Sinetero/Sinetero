// "Amit Kumar" is shown publicly as "Amit K."
export function publicName(fullName) {
  const [first, ...rest] = String(fullName || '')
    .trim()
    .split(/\s+/)
  if (!first) return 'Customer'
  return rest.length ? `${first} ${rest.at(-1)[0]}.` : first
}
