import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, CalendarDays, Package, Heart, ShoppingBag, MapPin } from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme, SEGMENTS } from '../lib/theme'
import { gbp, num, pct, dateLabel } from '../lib/format'
import { PageHeader, Card, DataTable, Loading, ErrorBox, Badge } from '../components/ui'
import { SEGMENT_INFO } from './Segments'

/** Probabilities are never shown as a certain 0% or 100%. */
const prob = (v) => (v > 0.99 ? '>99%' : v < 0.01 ? '<1%' : pct(v, 0))
const days = (v) => `${num(v)} ${v === 1 ? 'day' : 'days'}`

/** Compare one customer's value with the typical (median) customer on a simple bar. */
function Compare({ label, value, median, format, lowerIsBetter = false, color }) {
  const max = Math.max(value, median) * 1.15 || 1
  const better = lowerIsBetter ? value < median : value > median
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[13px]">
        <span className="text-ink-2">{label}</span>
        <span className="font-semibold text-ink">{format(value)}</span>
      </div>
      <div className="relative h-2 rounded-full bg-surface-2">
        <div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: color }} />
        <div className="absolute -top-1 h-4 w-0.5 rounded bg-ink" style={{ left: `${(median / max) * 100}%` }} title="Typical customer (median)" />
      </div>
      <div className="mt-1 text-[11px] text-ink-2">
        Typical customer: {format(median)} · <span className={better ? 'text-good' : ''}>{better ? 'better than typical' : 'below typical'}</span>
      </div>
    </div>
  )
}

function Meter({ value, color }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full" style={{ width: `${value * 100}%`, background: color }} />
    </div>
  )
}

function Detail({ c, summary, onClose }) {
  const { segmentColor, p } = useTheme()
  const info = SEGMENT_INFO[c.segment]
  const col = segmentColor(c.segment)
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-ink-2">Customer</div>
          <div className="font-mono text-2xl font-semibold text-ink">#{c.id}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge color={col}>{c.segment}</Badge>
            <Badge>
              <MapPin size={11} /> {c.country}
            </Badge>
          </div>
        </div>
        <button onClick={onClose} className="rounded-md p-1 text-ink-3 hover:bg-surface-2 hover:text-ink" aria-label="Close details">
          <X size={18} />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-surface-2 p-3">
          <div className="text-xs text-ink-2">Chance to buy (next 3 months)</div>
          <div className="mt-1 text-xl font-semibold text-ink">{prob(c.buy_probability)}</div>
          <div className="mt-2">
            <Meter value={c.buy_probability} color={p.series[0]} />
          </div>
        </div>
        <div className="rounded-lg bg-surface-2 p-3">
          <div className="text-xs text-ink-2">Predicted spend (next 3 months)</div>
          <div className="mt-1 text-xl font-semibold text-ink">{gbp(c.predicted_spend)}</div>
          <div className="mt-2 text-[11px] text-ink-2">10 Dec 2011 – 10 Mar 2012</div>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <Compare label="Days since last order" value={c.recency} median={summary.median_recency} format={days} lowerIsBetter color={col} />
        <Compare label="Number of orders" value={c.frequency} median={summary.median_frequency} format={num} color={col} />
        <Compare label="Total spend" value={c.monetary} median={summary.median_monetary} format={(v) => gbp(v)} color={col} />
        <Compare label="Average order value" value={c.aov} median={summary.median_aov} format={(v) => gbp(v)} color={col} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[13px]">
        {[
          [CalendarDays, 'First order', dateLabel(c.first)],
          [CalendarDays, 'Last order', dateLabel(c.last)],
          [Package, 'Different products', num(c.products)],
          [ShoppingBag, 'Units bought', num(c.items)],
        ].map(([Icon, label, value]) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 text-xs text-ink-2">
              <Icon size={12} /> {label}
            </dt>
            <dd className="mt-0.5 font-medium text-ink">{value}</dd>
          </div>
        ))}
        <div className="col-span-2">
          <dt className="flex items-center gap-1.5 text-xs text-ink-2">
            <Heart size={12} /> Favourite product (by spend)
          </dt>
          <dd className="mt-0.5 font-medium text-ink">{c.favourite}</dd>
        </div>
      </dl>

      <div className="mt-5 rounded-lg border-l-4 bg-surface-2 p-3 text-[13px] leading-relaxed text-ink" style={{ borderColor: col }}>
        <span className="font-semibold">Recommended action: </span>
        {info.action}
      </div>
    </Card>
  )
}

export default function Explorer() {
  const { data, ready, error } = useData('customer_lookup', 'customers')
  const { segmentColor } = useTheme()
  const [query, setQuery] = useState('')
  const [segment, setSegment] = useState('All')
  const [country, setCountry] = useState('All')
  // the selected customer lives in the URL (/#/explorer?id=12346) so a profile can be linked or bookmarked
  const [params, setParams] = useSearchParams()
  const selected = params.get('id') ? Number(params.get('id')) : null
  const setSelected = (id) => setParams(id == null ? {} : { id: String(id) }, { replace: true })

  const customers = useMemo(() => {
    if (!ready) return []
    const { fields, rows } = data[0]
    return rows.map((r) => {
      const o = Object.fromEntries(fields.map((f, i) => [f, r[i]]))
      o.segment = SEGMENTS[o.segment]
      return o
    })
  }, [ready, data])

  const countries = useMemo(() => {
    const counts = {}
    customers.forEach((c) => (counts[c.country] = (counts[c.country] || 0) + 1))
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [customers])

  const filtered = useMemo(() => {
    const q = query.trim()
    return customers.filter(
      (c) => (segment === 'All' || c.segment === segment) && (country === 'All' || c.country === country) && (!q || String(c.id).includes(q)),
    )
  }, [customers, query, segment, country])

  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const summary = data[1].summary
  const selectedCustomer = selected != null ? customers.find((c) => c.id === selected) : null
  const segCounts = Object.fromEntries(SEGMENTS.map((s) => [s, customers.filter((c) => c.segment === s).length]))

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Steps 5 & 6 in action" title="Customer Explorer">
        Find any of the {num(customers.length)} customers to see their purchase history summary, the segment K-Means placed them in, and what our
        model predicts they will do next.
      </PageHeader>

      {/* filter row: scopes the table below */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center">
        <label className="relative block lg:w-64">
          <Search size={15} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value.replace(/\D/g, ''))}
            placeholder="Search Customer ID"
            inputMode="numeric"
            className="w-full rounded-lg border border-line bg-surface py-2 pr-3 pl-8 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-accent"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...SEGMENTS].map((s) => (
            <button
              key={s}
              onClick={() => setSegment(s)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                segment === s ? 'border-accent bg-accent-soft text-ink' : 'border-line text-ink-2 hover:text-ink'
              }`}
            >
              {s !== 'All' && <span className="h-2 w-2 rounded-full" style={{ background: segmentColor(s) }} />}
              {s}
              <span className="tabular text-ink-3">{s === 'All' ? num(customers.length) : num(segCounts[s])}</span>
            </button>
          ))}
        </div>
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent lg:ml-auto"
          aria-label="Filter by country"
        >
          <option value="All">All countries</option>
          {countries.map(([c, n]) => (
            <option key={c} value={c}>
              {c} ({n})
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className={selectedCustomer ? 'xl:col-span-3' : 'xl:col-span-5'} title={`${num(filtered.length)} customers`} subtitle="Click a row to see the customer’s profile and prediction">
          <DataTable
            key={`${segment}|${country}|${query}`}
            rows={filtered}
            pageSize={15}
            rowKey={(r) => r.id}
            activeKey={selected}
            onRowClick={(r) => setSelected(r.id)}
            columns={[
              { key: 'id', label: 'Customer', render: (r) => <span className="font-mono">{r.id}</span> },
              { key: 'segment', label: 'Segment', render: (r) => <Badge color={segmentColor(r.segment)}>{r.segment}</Badge> },
              // with the profile panel open there is less room: country and last order are shown in the panel instead
              ...(selectedCustomer ? [] : [{ key: 'country', label: 'Country', render: (r) => <span className="whitespace-nowrap">{r.country}</span> }]),
              { key: 'monetary', label: 'Total spend', align: 'right', render: (r) => gbp(r.monetary) },
              { key: 'frequency', label: 'Orders', align: 'right' },
              ...(selectedCustomer ? [] : [{ key: 'recency', label: 'Last order', align: 'right', render: (r) => `${num(r.recency)}d ago` }]),
              { key: 'buy_probability', label: 'Buy chance', align: 'right', render: (r) => prob(r.buy_probability) },
              { key: 'predicted_spend', label: 'Predicted', align: 'right', render: (r) => gbp(r.predicted_spend) },
            ]}
          />
        </Card>
        {selectedCustomer && (
          <div className="xl:col-span-2">
            <div className="xl:sticky xl:top-20">
              <Detail c={selectedCustomer} summary={summary} onClose={() => setSelected(null)} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
