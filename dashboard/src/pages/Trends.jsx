import { useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceDot, Label,
} from 'recharts'
import { useData } from '../lib/data'
import { useTheme } from '../lib/theme'
import { gbp, gbpCompact, num, monthLabel, MONTH_NAMES, compact } from '../lib/format'
import { PageHeader, Card, ChartCard, Insight, Legend, Segmented, Loading, ErrorBox, TooltipBox, Stat } from '../components/ui'
import { useAxis, Heatmap } from '../components/charts'

const METRICS = {
  revenue: { label: 'Revenue', fmt: gbp, axis: gbpCompact },
  orders: { label: 'Orders', fmt: num, axis: compact },
  customers: { label: 'Active customers', fmt: num, axis: compact },
  aov: { label: 'Avg order value', fmt: (v) => gbp(v, 2), axis: (v) => `£${v}` },
}

export default function Trends() {
  const { data, ready, error } = useData('trends', 'overview')
  const { p } = useTheme()
  const ax = useAxis()
  const [metric, setMetric] = useState('revenue')

  const derived = useMemo(() => {
    if (!ready) return null
    const [tr] = data
    const n = tr.monthly.length
    // complete months use `value`; the partial last month (only 9 days of Dec 2011) is drawn dashed
    const series = tr.monthly.map((m, i) => ({
      ...m,
      value: m.partial ? null : m[metric],
      partialValue: i >= n - 2 ? m[metric] : null,
    }))
    // calendar-month comparison of 2010 vs 2011 (both have complete Jan–Nov)
    const yoy = MONTH_NAMES.map((name, i) => {
      const key = String(i + 1).padStart(2, '0')
      const a = tr.monthly.find((m) => m.month === `2010-${key}`)
      const b = tr.monthly.find((m) => m.month === `2011-${key}` && !m.partial)
      return { name, y2010: a?.revenue ?? null, y2011: b?.revenue ?? null }
    })
    return { series, yoy }
  }, [ready, data, metric])

  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [tr, ov] = data
  const M = METRICS[metric]
  const full = tr.monthly.filter((m) => !m.partial)
  const peak = full.reduce((a, b) => (b.revenue > a.revenue ? b : a))
  const low = full.reduce((a, b) => (b.revenue < a.revenue ? b : a))
  const nov11 = tr.monthly.find((m) => m.month === '2011-11')
  const nov10 = tr.monthly.find((m) => m.month === '2010-11')
  const sepNov = (y) => ['09', '10', '11'].reduce((s, mm) => s + tr.monthly.find((m) => m.month === `${y}-${mm}`).revenue, 0)
  const yearTotal = (y) => tr.monthly.filter((m) => m.month.startsWith(y)).reduce((s, m) => s + m.revenue, 0)
  const autumnShare = sepNov('2011') / (yearTotal('2011') - tr.monthly.find((m) => m.month === '2011-12').revenue)

  const busiestDay = tr.weekday.reduce((a, b) => (b.revenue > a.revenue ? b : a))
  const busiestHour = tr.hourly.reduce((a, b) => (b.revenue > a.revenue ? b : a))
  const hourLabel = (h) => `${String(h).padStart(2, '0')}:00`

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Step 3 · Exploratory data analysis" title="Sales Trends">
        How sales change over time — by month, season, weekday and hour. All charts use the cleaned sales data (including guest orders
        without a Customer ID, except where customers are counted).
      </PageHeader>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Best month" value={monthLabel(peak.month)} note={`${gbpCompact(peak.revenue)} revenue`} />
        <Stat label="Quietest month" value={monthLabel(low.month)} note={`${gbpCompact(low.revenue)} revenue`} />
        <Stat label="Sep–Nov share of 2011" value={`${Math.round(autumnShare * 100)}%`} note="of Jan–Nov revenue in 3 months" />
        <Stat
          label="Nov 2011 vs Nov 2010"
          value={`${nov11.revenue > nov10.revenue ? '+' : ''}${(((nov11.revenue - nov10.revenue) / nov10.revenue) * 100).toFixed(0)}%`}
          note={`${gbpCompact(nov11.revenue)} vs ${gbpCompact(nov10.revenue)}`}
          tone={nov11.revenue > nov10.revenue ? 'good' : undefined}
        />
      </section>

      <ChartCard
        title={`Monthly ${M.label.toLowerCase()}`}
        subtitle="December 2011 (dashed) only contains 9 days of data, so its drop is not real"
        right={<Segmented size="sm" value={metric} onChange={setMetric} options={Object.entries(METRICS).map(([value, m]) => ({ value, label: m.label }))} />}
        table={{
          rows: tr.monthly,
          pageSize: 13,
          columns: [
            { key: 'month', label: 'Month', render: (r) => monthLabel(r.month) + (r.partial ? ' (partial)' : '') },
            { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => gbp(r.revenue) },
            { key: 'orders', label: 'Orders', align: 'right', render: (r) => num(r.orders) },
            { key: 'customers', label: 'Customers', align: 'right', render: (r) => num(r.customers) },
            { key: 'aov', label: 'Avg order', align: 'right', render: (r) => gbp(r.aov, 2) },
          ],
        }}
      >
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={derived.series} margin={{ top: 24, right: 16, left: 4, bottom: 0 }}>
            <CartesianGrid {...ax.grid} />
            <XAxis dataKey="month" {...ax.x} tickFormatter={(m) => monthLabel(m, true)} interval="preserveStartEnd" minTickGap={14} />
            <YAxis {...ax.y} tickFormatter={M.axis} domain={[0, 'auto']} />
            <Tooltip
              cursor={ax.lineCursor}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload
                return (
                  <TooltipBox
                    title={monthLabel(d.month) + (d.partial ? ' (9 days only)' : '')}
                    rows={[
                      { label: M.label, value: M.fmt(d[metric]), color: p.series[0] },
                      ...(metric !== 'orders' ? [{ label: 'Orders', value: num(d.orders) }] : []),
                      ...(metric !== 'customers' ? [{ label: 'Customers', value: num(d.customers) }] : []),
                    ]}
                  />
                )
              }}
            />
            <Line type="monotone" dataKey="value" stroke={p.series[0]} strokeWidth={2} dot={{ r: 3, fill: p.series[0], strokeWidth: 0 }} activeDot={{ r: 5, stroke: p.surface, strokeWidth: 2 }} connectNulls={false} />
            <Line type="monotone" dataKey="partialValue" stroke={p.series[0]} strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={false} legendType="none" />
            {metric === 'revenue' &&
              ['2010', '2011'].map((y) => {
                const pk = full.filter((m) => m.month.startsWith(y)).reduce((a, b) => (b.revenue > a.revenue ? b : a))
                return (
                  <ReferenceDot key={y} x={pk.month} y={pk.revenue} r={5} fill={p.series[0]} stroke={p.surface} strokeWidth={2}>
                    <Label value={`Peak ${gbpCompact(pk.revenue)}`} position="top" offset={10} style={{ fill: p.ink, fontSize: 11, fontWeight: 600 }} />
                  </ReferenceDot>
                )
              })}
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Seasonality: 2010 vs 2011"
          subtitle="Monthly revenue by calendar month — both years follow the same pattern"
          table={{
            rows: derived.yoy,
            columns: [
              { key: 'name', label: 'Month', sortable: false },
              { key: 'y2010', label: '2010', align: 'right', render: (r) => gbp(r.y2010) },
              { key: 'y2011', label: '2011', align: 'right', render: (r) => (r.y2011 == null ? 'partial' : gbp(r.y2011)) },
            ],
          }}
        >
          <Legend items={[{ label: '2010', color: p.series[0], line: true }, { label: '2011', color: p.series[1], line: true }]} />
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={derived.yoy} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="name" {...ax.x} />
              <YAxis {...ax.y} tickFormatter={gbpCompact} />
              <Tooltip
                cursor={ax.lineCursor}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <TooltipBox
                      title={label}
                      rows={[
                        { label: '2010', value: gbp(payload[0].payload.y2010), color: p.series[0] },
                        { label: '2011', value: payload[0].payload.y2011 == null ? '–' : gbp(payload[0].payload.y2011), color: p.series[1] },
                      ]}
                    />
                  ) : null
                }
              />
              <Line type="monotone" dataKey="y2010" stroke={p.series[0]} strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: p.series[0] }} />
              <Line type="monotone" dataKey="y2011" stroke={p.series[1]} strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: p.series[1] }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="New vs returning customers"
          subtitle="Identified customers active each month (Dec 2009 counts everyone as new: the data starts there)"
          table={{
            rows: tr.monthly,
            pageSize: 13,
            columns: [
              { key: 'month', label: 'Month', render: (r) => monthLabel(r.month) },
              { key: 'returning_customers', label: 'Returning', align: 'right', render: (r) => num(r.returning_customers) },
              { key: 'new_customers', label: 'New', align: 'right', render: (r) => num(r.new_customers) },
            ],
          }}
        >
          <Legend items={[{ label: 'Returning customers', color: p.series[0] }, { label: 'New customers', color: p.series[1] }]} />
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={tr.monthly.slice(1)} margin={{ top: 8, right: 8, left: 4, bottom: 0 }} barCategoryGap={3}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="month" {...ax.x} tickFormatter={(m) => monthLabel(m, true)} interval={2} />
              <YAxis {...ax.y} tickFormatter={compact} />
              <Tooltip
                cursor={ax.cursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox
                      title={monthLabel(payload[0].payload.month)}
                      rows={[
                        { label: 'Returning', value: num(payload[0].payload.returning_customers), color: p.series[0] },
                        { label: 'New', value: num(payload[0].payload.new_customers), color: p.series[1] },
                      ]}
                    />
                  ) : null
                }
              />
              <Bar dataKey="returning_customers" stackId="c" fill={p.series[0]} stroke={p.surface} strokeWidth={1} />
              <Bar dataKey="new_customers" stackId="c" fill={p.series[1]} radius={[3, 3, 0, 0]} stroke={p.surface} strokeWidth={1} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Card title="When do customers buy?" subtitle="Total revenue by weekday and hour of day (shop time, UK)">
        <Heatmap
          rows={tr.heatmap.weekdays}
          cols={tr.heatmap.hours}
          values={tr.heatmap.values}
          colLabel={(h) => String(h).padStart(2, '0')}
          rowLabel={(d) => d.slice(0, 3)}
          format={(v) => gbp(v)}
          cellHeight={34}
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <ChartCard title="Revenue by weekday" subtitle="Almost no trading on Saturdays">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={tr.weekday} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="day" {...ax.x} tickFormatter={(d) => d.slice(0, 3)} />
              <YAxis {...ax.y} tickFormatter={gbpCompact} />
              <Tooltip
                cursor={ax.cursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox title={payload[0].payload.day} rows={[{ label: 'Revenue', value: gbp(payload[0].payload.revenue), color: p.series[0] }, { label: 'Orders', value: num(payload[0].payload.orders) }]} />
                  ) : null
                }
              />
              <Bar dataKey="revenue" fill={p.series[0]} radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Revenue by hour" subtitle="Business-hours buying: wholesalers ordering from work">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={tr.hourly} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="hour" {...ax.x} tickFormatter={(h) => String(h).padStart(2, '0')} interval={1} />
              <YAxis {...ax.y} tickFormatter={gbpCompact} />
              <Tooltip
                cursor={ax.cursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox title={hourLabel(payload[0].payload.hour)} rows={[{ label: 'Revenue', value: gbp(payload[0].payload.revenue), color: p.series[0] }]} />
                  ) : null
                }
              />
              <Bar dataKey="revenue" fill={p.series[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Cancellation rate" subtitle="Share of product invoices that were cancellations">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={tr.cancellations} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="month" {...ax.x} tickFormatter={(m) => monthLabel(m, true)} interval={5} />
              <YAxis {...ax.y} tickFormatter={(v) => `${v}%`} domain={[0, 'auto']} width={40} />
              <Tooltip
                cursor={ax.lineCursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox title={monthLabel(payload[0].payload.month)} rows={[{ label: 'Cancelled invoices', value: `${payload[0].payload.rate.toFixed(1)}%`, color: p.series[0] }]} />
                  ) : null
                }
              />
              <Line type="monotone" dataKey="rate" stroke={p.series[0]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Insight action="Build stock and launch marketing campaigns in August, before the September–November rush; schedule promotions and customer-service staff for Tuesday–Thursday late mornings, when most orders arrive.">
        <p>
          Sales are <span className="font-semibold">strongly seasonal</span>: in both years revenue climbs from September and peaks in
          November as shops stock up for Christmas. In 2011, September–November alone produced{' '}
          <span className="font-semibold">{Math.round(autumnShare * 100)}%</span> of January–November revenue.
        </p>
        <p>
          Customers buy during <span className="font-semibold">business hours</span> — the busiest day is {busiestDay.day} and the busiest
          hour starts at {hourLabel(busiestHour.hour)}. There is almost no Saturday trading, which fits a business that sells mostly to
          other businesses. About {Math.round(ov.kpis.cancellation_rate_orders * 100)}% of product invoices are cancellations.
        </p>
      </Insight>
    </div>
  )
}
