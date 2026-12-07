// Weeks start on Monday. Keys are ISO dates (YYYY-MM-DD) of that Monday, in local time.
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack']

function pad(n) {
  return String(n).padStart(2, '0')
}

export function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function weekKeyFor(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  return dateKey(d)
}

export function shiftWeek(key, weeks) {
  const d = parseKey(key)
  d.setDate(d.getDate() + weeks * 7)
  return dateKey(d)
}

export function dayDate(key, dayIndex) {
  const d = parseKey(key)
  d.setDate(d.getDate() + dayIndex)
  return d
}

export function formatWeek(key) {
  const start = parseKey(key)
  const end = dayDate(key, 6)
  const opts = { month: 'short', day: 'numeric' }
  return `${start.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, opts)}`
}
