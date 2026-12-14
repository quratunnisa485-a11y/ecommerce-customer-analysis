// Small helpers so every number on the dashboard is formatted the same way.

export const num = (v, d = 0) =>
  v == null ? '–' : Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d })

export const gbp = (v, d = 0) => (v == null ? '–' : `£${num(v, d)}`)

export function gbpCompact(v) {
  if (v == null) return '–'
  const a = Math.abs(v)
  if (a >= 1e6) return `£${(v / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`
  if (a >= 1e3) return `£${(v / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '')}k`
  return `£${v.toFixed(0)}`
}

export function compact(v) {
  if (v == null) return '–'
  const a = Math.abs(v)
  if (a >= 1e6) return `${(v / 1e6).toFixed(1)}M`
  if (a >= 1e4) return `${(v / 1e3).toFixed(0)}k`
  return num(v)
}

export const pct = (v, d = 1) => (v == null ? '–' : `${(v * 100).toFixed(d)}%`)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const MONTH_NAMES = MONTHS

/** '2010-11' → 'Nov 2010' (or 'Nov ’10' when short) */
export function monthLabel(ym, short = false) {
  const [y, m] = ym.split('-')
  return short ? `${MONTHS[+m - 1]} ’${y.slice(2)}` : `${MONTHS[+m - 1]} ${y}`
}

/** '2011-12-09' → '9 Dec 2011' */
export function dateLabel(iso) {
  if (!iso) return '–'
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${+d} ${MONTHS[+m - 1]} ${y}`
}

export const titleCase = (s) =>
  (s || '').toLowerCase().replace(/(^|[\s/(-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
