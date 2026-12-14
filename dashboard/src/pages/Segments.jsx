import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Label } from 'recharts'
import { Crown, Sprout, AlertTriangle, Moon, Check } from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme, SEGMENTS } from '../lib/theme'
import { gbp, gbpCompact, num, pct, compact } from '../lib/format'
import { PageHeader, Card, ChartCard, Insight, Loading, ErrorBox, TooltipBox, DataTable } from '../components/ui'
import { useAxis, SegmentedBar } from '../components/charts'

export const SEGMENT_INFO = {
  Champions: {
    icon: Crown,
    who: 'Bought recently, buy very often and spend the most.',
    action: 'Reward and retain: VIP / loyalty programme, early access to new autumn ranges, personal account contact, ask for referrals.',
  },
  'Recent Customers': {
    icon: Sprout,
    who: 'Bought recently but have placed only a few orders so far.',
    action: 'Nurture: welcome e-mails, recommendations based on their first orders, a small incentive for the next order to build the habit.',
  },
  'At Risk': {
    icon: AlertTriangle,
    who: 'Used to buy regularly and spend well, but have not ordered for months.',
    action: 'Win back now: personal “we miss you” offers on products they used to buy, before they become lost.',
  },
  'Lost / Hibernating': {
    icon: Moon,
    who: 'Bought once or twice, a long time ago, and spent little.',
    action: 'Low-cost reactivation only: include them in big seasonal (Sep–Nov) campaigns; avoid expensive targeting.',
  },
}

const STEPS = [
  'Take Recency, Frequency and Monetary for every customer',
  'Log-transform them (spending is very skewed)',
  'Standardise: mean 0, standard deviation 1, so all three count equally',
  'Run K-Means for k = 2 … 10 and compare elbow + silhouette',
  'Choose k = 4 and name each cluster from its average behaviour',
]

export default function Segments() {
  const { data, ready, error } = useData('segments')
  const { p, segmentColor } = useTheme()
  const ax = useAxis()
  const [visible, setVisible] = useState(() => new Set(SEGMENTS))

  const scatter = useMemo(() => {
    if (!ready) return []
    const [sg] = data
    return sg.order.map((name, i) => ({
      name,
      points: sg.scatter.filter((d) => d[3] === i).map(([recency, frequency, monetary]) => ({ recency, frequency, monetary: Math.max(monetary, 1), segment: name })),
    }))
  }, [ready, data])

  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [sg] = data
  const prof = Object.fromEntries(sg.profiles.map((s) => [s.segment, s]))
  const chosen = sg.k_selection.find((k) => k.k === sg.chosen_k)
  const toggle = (name) =>
    setVisible((v) => {
      const n = new Set(v)
      n.has(name) ? n.delete(name) : n.add(name)
      return n.size ? n : new Set(SEGMENTS)
    })

  const kTable = { rows: sg.k_selection, columns: [{ key: 'k', label: 'k' }, { key: 'inertia', label: 'Inertia', align: 'right', render: (r) => num(r.inertia) }, { key: 'silhouette', label: 'Silhouette', align: 'right', render: (r) => r.silhouette.toFixed(3) }] }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Step 5 · Unsupervised machine learning" title="Customer Segments">
        K-Means clustering groups customers who behave alike. Nobody told the algorithm what the groups should be — it found them in the data,
        and we named them afterwards.
      </PageHeader>

      {/* segment cards */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {sg.order.map((name) => {
          const s = prof[name]
          const Info = SEGMENT_INFO[name]
          return (
            <div key={name} className="flex flex-col rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg text-white" style={{ background: segmentColor(name) }}>
                  <Info.icon size={19} />
                </div>
                <div>
                  <h3 className="font-semibold text-ink">{name}</h3>
                  <p className="text-xs text-ink-2">{num(s.customers)} customers · {pct(s.customer_share, 0)}</p>
                </div>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{Info.who}</p>
              <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-line py-3 text-center">
                <div>
                  <dt className="text-[11px] text-ink-2">Recency</dt>
                  <dd className="text-sm font-semibold text-ink">{num(s.recency_median)}d</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-2">Orders</dt>
                  <dd className="text-sm font-semibold text-ink">{num(s.frequency_median)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-2">Spend</dt>
                  <dd className="text-sm font-semibold text-ink">{gbpCompact(s.monetary_median)}</dd>
                </div>
              </dl>
              <div className="mt-3 flex items-baseline justify-between text-[13px]">
                <span className="text-ink-2">Share of revenue</span>
                <span className="text-lg font-semibold text-ink">{pct(s.revenue_share, 0)}</span>
              </div>
              <p className="mt-3 rounded-lg bg-surface-2 p-3 text-[12.5px] leading-relaxed text-ink">
                <span className="font-semibold">Action: </span>
                {Info.action}
              </p>
            </div>
          )
        })}
      </section>

      <Card title="Who brings the money?" subtitle="Each segment’s share of customers compared with its share of revenue (medians shown on the cards above)">
        <div className="space-y-5">
          <SegmentedBar label="Share of customers" format={(v) => pct(v, 0)} parts={sg.order.map((n) => ({ label: n, value: prof[n].customer_share, color: segmentColor(n) }))} />
          <SegmentedBar label="Share of revenue" format={(v) => pct(v, 0)} parts={sg.order.map((n) => ({ label: n, value: prof[n].revenue_share, color: segmentColor(n) }))} />
          <div className="flex flex-wrap gap-4 text-xs text-ink-2">
            {sg.order.map((n) => (
              <span key={n} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: segmentColor(n) }} />
                {n}
              </span>
            ))}
          </div>
        </div>
      </Card>

      <ChartCard
        title="Customers on the map: recency vs spend"
        subtitle={`A random sample of ${num(sg.scatter.length)} customers. Spend uses a log scale. Click a segment to show or hide it.`}
        right={
          <div className="flex flex-wrap gap-1.5">
            {sg.order.map((n) => (
              <button
                key={n}
                onClick={() => toggle(n)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-opacity ${visible.has(n) ? 'border-line text-ink' : 'border-line text-ink-3 opacity-60'}`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: segmentColor(n) }} />
                {n}
                {visible.has(n) && <Check size={12} />}
              </button>
            ))}
          </div>
        }
      >
        <ResponsiveContainer width="100%" height={400}>
          <ScatterChart margin={{ top: 8, right: 16, left: 8, bottom: 20 }}>
            <CartesianGrid {...ax.grid} vertical />
            <XAxis type="number" dataKey="recency" name="Recency" {...ax.x} domain={[0, 750]} ticks={[0, 90, 180, 365, 540, 730]}>
              <Label value="Days since last order (recency)" position="bottom" offset={4} style={{ fill: p.tick, fontSize: 11 }} />
            </XAxis>
            <YAxis type="number" dataKey="monetary" name="Spend" scale="log" domain={[10, 1000000]} allowDataOverflow {...ax.y} tickFormatter={gbpCompact} ticks={[10, 100, 1000, 10000, 100000, 1000000]} />
            <ZAxis range={[28, 28]} />
            <Tooltip
              cursor={{ stroke: p.axis, strokeDasharray: '0' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload
                return (
                  <TooltipBox
                    title={d.segment}
                    rows={[
                      { label: 'Days since last order', value: num(d.recency), color: segmentColor(d.segment) },
                      { label: 'Orders', value: num(d.frequency) },
                      { label: 'Total spend', value: gbp(d.monetary) },
                    ]}
                  />
                )
              }}
            />
            {scatter
              .filter((s) => visible.has(s.name))
              .map((s) => (
                <Scatter key={s.name} name={s.name} data={s.points} fill={segmentColor(s.name)} fillOpacity={0.75} stroke={p.surface} strokeWidth={1} isAnimationActive={false} />
              ))}
          </ScatterChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2" title="How the segmentation was done">
          <ol className="space-y-3">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-3 text-[13.5px] leading-snug text-ink">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-lg bg-surface-2 p-4 text-[13px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Why k = {sg.chosen_k}?</span> k = 2 has the best silhouette score but only splits customers
            into “good” and “bad”. The elbow curve flattens around k = 4, where the silhouette ({chosen.silhouette.toFixed(2)}) is still reasonable,
            and four groups are easy to understand and act on.
          </div>
        </Card>

        <div className="grid gap-6 sm:grid-cols-2 xl:col-span-3">
          <ChartCard title="Elbow method" subtitle="Inertia (lower = tighter clusters)" table={kTable}>
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={sg.k_selection} margin={{ top: 8, right: 12, left: 0, bottom: 12 }}>
                <CartesianGrid {...ax.grid} />
                <XAxis dataKey="k" {...ax.x}>
                  <Label value="number of clusters (k)" position="bottom" offset={0} style={{ fill: p.tick, fontSize: 11 }} />
                </XAxis>
                <YAxis {...ax.y} tickFormatter={compact} width={40} />
                <ReferenceLine x={sg.chosen_k} stroke={p.axis} />
                <Tooltip cursor={ax.lineCursor} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={`k = ${payload[0].payload.k}`} rows={[{ label: 'Inertia', value: num(payload[0].payload.inertia), color: p.series[0] }]} /> : null)} />
                <Line dataKey="inertia" stroke={p.series[0]} strokeWidth={2} dot={{ r: 3.5, fill: p.series[0], strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Silhouette score" subtitle="How well separated the clusters are (higher = better)" table={kTable}>
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={sg.k_selection} margin={{ top: 8, right: 12, left: 0, bottom: 12 }}>
                <CartesianGrid {...ax.grid} />
                <XAxis dataKey="k" {...ax.x}>
                  <Label value="number of clusters (k)" position="bottom" offset={0} style={{ fill: p.tick, fontSize: 11 }} />
                </XAxis>
                <YAxis {...ax.y} domain={[0.2, 0.5]} tickFormatter={(v) => v.toFixed(2)} width={40} />
                <ReferenceLine x={sg.chosen_k} stroke={p.axis} />
                <Tooltip cursor={ax.lineCursor} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={`k = ${payload[0].payload.k}`} rows={[{ label: 'Silhouette', value: payload[0].payload.silhouette.toFixed(3), color: p.series[1] }]} /> : null)} />
                <Line dataKey="silhouette" stroke={p.series[1]} strokeWidth={2} dot={{ r: 3.5, fill: p.series[1], strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <ChartCard
          className="xl:col-span-2"
          title="Segments by country"
          subtitle="Number of customers in each segment, top 6 countries by customers"
          table={{ rows: sg.by_country, columns: [{ key: 'country', label: 'Country' }, ...sg.order.map((n) => ({ key: n, label: n, align: 'right', render: (r) => num(r[n]) }))] }}
        >
          <div className="mb-3 flex flex-wrap gap-4 text-xs text-ink-2">
            {sg.order.map((n) => (
              <span key={n} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: segmentColor(n) }} />
                {n}
              </span>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={sg.by_country.slice(1)} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="country" {...ax.x} tick={{ ...ax.x.tick, fontSize: 10.5 }} interval={0} />
              <YAxis {...ax.y} width={36} />
              <Tooltip
                cursor={ax.cursor}
                content={({ active, payload, label }) =>
                  active && payload?.length ? <TooltipBox title={label} rows={sg.order.map((n) => ({ label: n, value: num(payload[0].payload[n]), color: segmentColor(n) }))} /> : null
                }
              />
              {sg.order.map((n, i) => (
                <Bar key={n} dataKey={n} stackId="s" fill={segmentColor(n)} stroke={p.surface} strokeWidth={1} radius={i === sg.order.length - 1 ? [3, 3, 0, 0] : 0} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-xs text-ink-2">
            United Kingdom not drawn (it has {num(Object.values(sg.by_country[0]).slice(1).reduce((a, b) => a + b, 0))} customers and would hide
            the others) — see the table view.
          </p>
        </ChartCard>

        <Card className="xl:col-span-3" title="Segment profiles in numbers" subtitle="Averages (means) and medians for each segment">
          <DataTable
            compact
            rows={sg.profiles}
            rowKey={(r) => r.segment}
            columns={[
              { key: 'segment', label: 'Segment', sortable: false, render: (r) => <span className="flex items-center gap-1.5 whitespace-nowrap"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: segmentColor(r.segment) }} />{r.segment}</span> },
              { key: 'recency_mean', label: 'Avg recency', align: 'right', render: (r) => `${num(r.recency_mean)}d` },
              { key: 'frequency_mean', label: 'Avg orders', align: 'right', render: (r) => num(r.frequency_mean, 1) },
              { key: 'monetary_mean', label: 'Avg spend', align: 'right', render: (r) => gbp(r.monetary_mean) },
              { key: 'aov_median', label: 'Median order', align: 'right', render: (r) => gbp(r.aov_median) },
              { key: 'one_time_share', label: 'One-time', align: 'right', render: (r) => pct(r.one_time_share, 0) },
              { key: 'buy_probability', label: 'Buy next 3m', align: 'right', render: (r) => pct(r.buy_probability, 0) },
            ]}
          />
          <p className="mt-3 text-xs leading-relaxed text-ink-2">“Buy next 3m” is the average probability from our prediction model that customers in the segment will order again between Dec 2011 and Mar 2012.</p>
        </Card>
      </div>

      <Insight action="Spend most retention effort on Champions (keep) and At Risk (win back) — together they bring the large majority of revenue. Recent Customers need nurturing to become Champions; Lost customers only justify cheap, seasonal reminders.">
        <p>
          The <span className="font-semibold">Champions</span> are only {pct(prof.Champions.customer_share, 0)} of customers but bring{' '}
          <span className="font-semibold">{pct(prof.Champions.revenue_share, 0)}</span> of revenue. The <span className="font-semibold">At Risk</span>{' '}
          group ({pct(prof['At Risk'].customer_share, 0)} of customers, {pct(prof['At Risk'].revenue_share, 0)} of revenue) used to buy regularly
          but hasn’t ordered for about {num(prof['At Risk'].recency_median)} days — losing them would be expensive.
        </p>
        <p>
          The largest group, <span className="font-semibold">Lost / Hibernating</span> ({pct(prof['Lost / Hibernating'].customer_share, 0)} of
          customers), brings only {pct(prof['Lost / Hibernating'].revenue_share, 0)} of revenue — {pct(prof['Lost / Hibernating'].one_time_share, 0)} of
          them ordered just once.
        </p>
      </Insight>
    </div>
  )
}
