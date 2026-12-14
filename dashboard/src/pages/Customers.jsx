import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Label } from 'recharts'
import { Clock, Repeat, PoundSterling, Users, UserMinus, Crown } from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme } from '../lib/theme'
import { gbp, num, pct, compact, dateLabel } from '../lib/format'
import { PageHeader, Card, ChartCard, Insight, DataTable, Loading, ErrorBox, TooltipBox, Stat, Badge } from '../components/ui'
import { useAxis, Heatmap } from '../components/charts'

function Histogram({ data, color, title, unit }) {
  const ax = useAxis()
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid {...ax.grid} />
        <XAxis dataKey="bin" {...ax.x} interval={0} tick={{ ...ax.x.tick, fontSize: 10 }} angle={-35} textAnchor="end" height={52} />
        <YAxis {...ax.y} tickFormatter={compact} width={40} />
        <Tooltip
          cursor={ax.cursor}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TooltipBox title={`${title}: ${payload[0].payload.bin}${unit}`} rows={[{ label: 'Customers', value: num(payload[0].payload.customers), color }]} />
            ) : null
          }
        />
        <Bar dataKey="customers" fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export default function Customers() {
  const { data, ready, error } = useData('customers')
  const { p, segmentColor } = useTheme()
  const ax = useAxis()
  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [cu] = data
  const s = cu.summary
  const at20 = cu.pareto.reduce((a, b) => (Math.abs(b.customers_pct - 20) < Math.abs(a.customers_pct - 20) ? b : a))
  const at50 = cu.pareto.find((d) => d.revenue_pct >= 50)
  const histTable = (rows, label) => ({ rows, columns: [{ key: 'bin', label, sortable: false }, { key: 'customers', label: 'Customers', align: 'right', render: (r) => num(r.customers) }] })

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Step 4 · Customer analysis" title="Customer Analysis (RFM)">
        For each of the {num(s.customers)} identified customers we measure three simple things — the classic RFM model used by marketing
        teams everywhere.
      </PageHeader>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Clock, letter: 'R', name: 'Recency', q: 'How recently did they buy?', d: `Days between the customer’s last order and the end of the data (${dateLabel(s.ref_date)}). Smaller is better.`, color: p.series[0] },
          { icon: Repeat, letter: 'F', name: 'Frequency', q: 'How often do they buy?', d: 'Number of separate orders (invoices) the customer placed in the two years.', color: p.series[2] },
          { icon: PoundSterling, letter: 'M', name: 'Monetary', q: 'How much do they spend?', d: 'Total amount the customer spent, in pounds, after removing cancellations.', color: p.series[1] },
        ].map((c) => (
          <div key={c.name} className="rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ background: c.color }}>
                {c.letter}
              </div>
              <div>
                <div className="font-semibold text-ink">{c.name}</div>
                <div className="text-[13px] text-ink-2">{c.q}</div>
              </div>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{c.d}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Stat icon={Users} label="Customers" value={num(s.customers)} />
        <Stat icon={Clock} label="Median recency" value={`${num(s.median_recency)} days`} />
        <Stat icon={Repeat} label="Median frequency" value={`${num(s.median_frequency)} orders`} />
        <Stat icon={PoundSterling} label="Median spend" value={gbp(s.median_monetary)} note={`mean ${gbp(s.mean_monetary)}`} />
        <Stat icon={UserMinus} label="One-time buyers" value={pct(s.one_time_share, 0)} note="ordered only once" />
        <Stat icon={Crown} label="Top 20% customers" value={pct(s.top20_share, 0)} note="of all revenue" />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <ChartCard title="Recency" subtitle="Days since last order" table={histTable(cu.recency_hist, 'Days')}>
          <Histogram data={cu.recency_hist} color={p.series[0]} title="Recency" unit=" days" />
        </ChartCard>
        <ChartCard title="Frequency" subtitle="Number of orders" table={histTable(cu.frequency_hist, 'Orders')}>
          <Histogram data={cu.frequency_hist} color={p.series[2]} title="Frequency" unit=" orders" />
        </ChartCard>
        <ChartCard title="Monetary" subtitle="Total spend" table={histTable(cu.monetary_hist, 'Spend')}>
          <Histogram data={cu.monetary_hist} color={p.series[1]} title="Monetary" unit="" />
        </ChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Revenue concentration (Pareto curve)"
          subtitle="Customers sorted from biggest to smallest spender — how much revenue do the top x% bring?"
          table={{
            rows: cu.pareto.filter((_, i) => i % 10 === 0 || i === cu.pareto.length - 1),
            columns: [
              { key: 'customers_pct', label: 'Top % of customers', align: 'right', sortable: false, render: (r) => `${r.customers_pct.toFixed(0)}%` },
              { key: 'revenue_pct', label: '% of revenue', align: 'right', sortable: false, render: (r) => `${r.revenue_pct.toFixed(1)}%` },
            ],
          }}
        >
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={cu.pareto} margin={{ top: 16, right: 24, left: 0, bottom: 16 }}>
              <defs>
                <linearGradient id="paretoFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={p.series[0]} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={p.series[0]} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="customers_pct" type="number" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} {...ax.x} tickFormatter={(v) => `${v}%`}>
                <Label value="% of customers (biggest spenders first)" position="bottom" offset={2} style={{ fill: p.tick, fontSize: 11 }} />
              </XAxis>
              <YAxis {...ax.y} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={44} />
              <Tooltip
                cursor={ax.lineCursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox
                      title={`Top ${payload[0].payload.customers_pct.toFixed(0)}% of customers`}
                      rows={[{ label: 'Share of revenue', value: `${payload[0].payload.revenue_pct.toFixed(1)}%`, color: p.series[0] }]}
                    />
                  ) : null
                }
              />
              <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} stroke={p.axis} strokeWidth={1} />
              <Area type="monotone" dataKey="revenue_pct" stroke={p.series[0]} strokeWidth={2} fill="url(#paretoFill)" />
              <ReferenceDot x={at20.customers_pct} y={at20.revenue_pct} r={5} fill={p.series[0]} stroke={p.surface} strokeWidth={2}>
                <Label value={`Top 20% of customers → ${at20.revenue_pct.toFixed(0)}% of revenue`} position="right" offset={12} dy={18} style={{ fill: p.ink, fontSize: 12, fontWeight: 600 }} />
              </ReferenceDot>
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <Card title="How the features relate" subtitle="Correlation between customer features (log scale). Blue = move together, red = opposite">
          <Heatmap
            rows={cu.correlation.labels}
            cols={cu.correlation.labels}
            values={cu.correlation.values}
            colLabel={(c) => ({ Recency: 'Rec.', Frequency: 'Freq.', Monetary: 'Spend', AOV: 'AOV', Products: 'Prod.', TenureDays: 'Tenure' })[c] || c}
            minWidth={0}
            rowLabel={(r) => ({ TenureDays: 'Tenure', Monetary: 'Spend', AOV: 'Avg order', Products: 'Products' })[r] || r}
            format={(v) => v.toFixed(2)}
            diverging
            showValues
            cellHeight={36}
          />
        </Card>
      </div>

      <Card title="Top 10 customers by total spend" subtitle="Customer IDs are anonymous numbers in the dataset">
        <DataTable
          rows={cu.top_customers}
          rowKey={(r) => r.id}
          columns={[
            { key: 'rank', label: '#', sortable: false, render: (r) => <span className="text-ink-2">{cu.top_customers.indexOf(r) + 1}</span> },
            { key: 'id', label: 'Customer ID', render: (r) => <span className="font-mono">{r.id}</span> },
            { key: 'country', label: 'Country' },
            { key: 'segment', label: 'Segment', render: (r) => <Badge color={segmentColor(r.segment)}>{r.segment}</Badge> },
            { key: 'monetary', label: 'Total spend', align: 'right', render: (r) => gbp(r.monetary) },
            { key: 'frequency', label: 'Orders', align: 'right', render: (r) => num(r.frequency) },
            { key: 'recency', label: 'Days since last order', align: 'right', render: (r) => num(r.recency) },
          ]}
        />
      </Card>

      <Insight action="Treat the top customers as key accounts (personal contact, loyalty rewards), and design a “second order” campaign aimed at the large group of one-time buyers.">
        <p>
          Customer value is <span className="font-semibold">extremely uneven</span>: the median customer spent {gbp(s.median_monetary)}, but
          the mean is {gbp(s.mean_monetary)} because a few wholesalers spend hundreds of thousands. Just{' '}
          <span className="font-semibold">{at50.customers_pct.toFixed(0)}%</span> of customers generate half of all revenue, and the top 20%
          generate {pct(s.top20_share, 0)}.
        </p>
        <p>
          At the other end, <span className="font-semibold">{pct(s.one_time_share, 0)}</span> of customers bought only once. Recency,
          frequency and spend are strongly linked — customers who buy often also spend more and have bought more recently — which is why they
          group naturally into segments.
        </p>
      </Insight>
    </div>
  )
}
