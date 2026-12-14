import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  PoundSterling, Receipt, Users, Package, Globe2, ShoppingCart, ArrowRight, CalendarRange, Crown, Repeat, Snowflake, Target,
  Database, Eraser, Search, UserCheck, PieChart, BrainCircuit, BarChart3,
} from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme } from '../lib/theme'
import { gbp, gbpCompact, num, pct, monthLabel, dateLabel } from '../lib/format'
import { Card, Stat, Loading, ErrorBox, TooltipBox, Badge } from '../components/ui'
import { useAxis, SegmentedBar } from '../components/charts'

const PIPELINE = [
  { icon: Database, title: 'Data Understanding', text: 'Load 1M+ transactions from 2 Excel sheets and inspect every column.', to: '/dataset' },
  { icon: Eraser, title: 'Data Preparation', text: 'Remove duplicates, cancellations, fees and invalid rows.', to: '/dataset' },
  { icon: Search, title: 'Exploratory Analysis', text: 'Monthly trends, busy hours, top products and countries.', to: '/trends' },
  { icon: UserCheck, title: 'Customer Analysis', text: 'Recency, Frequency and Monetary value for every customer.', to: '/customers' },
  { icon: PieChart, title: 'Segmentation', text: 'K-Means clustering groups similar customers together.', to: '/segments' },
  { icon: BrainCircuit, title: 'Prediction', text: 'Predict who will buy in the next 3 months and how much.', to: '/prediction' },
  { icon: BarChart3, title: 'Visualization', text: 'This interactive dashboard presents every finding.', to: '/explorer' },
]

export default function Overview() {
  const { data, ready, error } = useData('overview', 'trends', 'segments', 'prediction')
  const { p, segmentColor } = useTheme()
  const ax = useAxis()
  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [ov, tr, seg, pred] = data
  const k = ov.kpis
  const monthly = tr.monthly.filter((m) => !m.partial)
  const peak = monthly.reduce((a, b) => (b.revenue > a.revenue ? b : a))
  const champions = seg.profiles.find((s) => s.segment === 'Champions')
  const bestClf = pred.classification.find((c) => c.model === pred.best_classifier)
  const bestReg = pred.regression.find((c) => c.model === pred.best_regressor)

  const findings = [
    { icon: Snowflake, title: 'Sales peak before Christmas', text: `Revenue climbs from September and peaks in November — ${monthLabel(peak.month)} was the best month at ${gbpCompact(peak.revenue)}.`, to: '/trends' },
    { icon: Crown, title: 'A few customers drive most revenue', text: `The top 20% of customers generate ${pct(ov.top20_share, 0)} of all revenue. The ${num(champions.customers)} “Champions” alone bring ${pct(champions.revenue_share, 0)}.`, to: '/customers' },
    { icon: Repeat, title: 'Many customers never return', text: `${pct(ov.one_time_share, 0)} of customers ordered only once — a big opportunity for retention campaigns.`, to: '/segments' },
    { icon: Target, title: 'Future buying is predictable', text: `Our model predicts who will buy in the next 3 months with ${pct(bestClf.accuracy, 0)} accuracy (ROC AUC ${bestClf.roc_auc.toFixed(2)}) and explains ${pct(bestReg.r2, 0)} of the variation in spending.`, to: '/prediction' },
  ]

  return (
    <div className="space-y-8">
      {/* hero */}
      <section className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 md:p-10">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-[0.12] blur-3xl"
          style={{ background: p.series[0] }}
        />
        <div className="relative max-w-3xl">
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge>Introduction to Data Science · Lab Project</Badge>
            <Badge>
              <CalendarRange size={12} /> {dateLabel(k.start)} – {dateLabel(k.end)}
            </Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink md:text-4xl">E-Commerce Customer Analysis System</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-2 md:text-lg">
            We analysed <span className="font-semibold text-ink">{num(ov.raw.rows)}</span> real transactions from a UK-based online
            gift retailer to understand <span className="text-ink">how customers buy</span>,{' '}
            <span className="text-ink">which groups they form</span> and <span className="text-ink">what they are likely to spend next</span>.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/segments" className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90">
              See customer segments <ArrowRight size={16} />
            </Link>
            <Link to="/explorer" className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-2">
              Look up a customer
            </Link>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat icon={PoundSterling} label="Total revenue" value={gbpCompact(k.revenue)} note="after cleaning" />
        <Stat icon={Receipt} label="Orders" value={num(k.orders)} note={`avg ${gbp(k.avg_order_value)} per order`} />
        <Stat icon={Users} label="Customers" value={num(k.customers)} note="with a known Customer ID" />
        <Stat icon={Package} label="Products" value={num(k.products)} note={`${num(k.items_sold)} units sold`} />
        <Stat icon={Globe2} label="Countries" value={k.countries} note="UK is the home market" />
        <Stat icon={ShoppingCart} label="Products per order" value={k.avg_products_per_order.toFixed(0)} note="mostly wholesale buyers" />
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Monthly revenue" subtitle="Two full years of sales — note the autumn peak each year">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthly} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ovFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={p.series[0]} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={p.series[0]} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="month" {...ax.x} tickFormatter={(m) => monthLabel(m, true)} interval={2} />
              <YAxis {...ax.y} tickFormatter={gbpCompact} />
              <Tooltip
                cursor={ax.lineCursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox
                      title={monthLabel(payload[0].payload.month)}
                      rows={[
                        { label: 'Revenue', value: gbp(payload[0].payload.revenue), color: p.series[0] },
                        { label: 'Orders', value: num(payload[0].payload.orders) },
                      ]}
                    />
                  ) : null
                }
              />
              <Area type="monotone" dataKey="revenue" stroke={p.series[0]} strokeWidth={2} fill="url(#ovFill)" activeDot={{ r: 5, strokeWidth: 2, stroke: p.surface }} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="xl:col-span-2" title="Customer segments at a glance" subtitle="Share of customers vs share of revenue (K-Means, k = 4)">
          <div className="space-y-5">
            <SegmentedBar
              label="Share of customers"
              format={(v) => pct(v, 0)}
              parts={ov.segments_preview.map((s) => ({ label: s.segment, value: s.customer_share, color: segmentColor(s.segment) }))}
            />
            <SegmentedBar
              label="Share of revenue"
              format={(v) => pct(v, 0)}
              parts={ov.segments_preview.map((s) => ({ label: s.segment, value: s.revenue_share, color: segmentColor(s.segment) }))}
            />
            <div className="grid grid-cols-2 gap-2 pt-1">
              {ov.segments_preview.map((s) => (
                <div key={s.segment} className="flex items-center gap-2 text-xs text-ink-2">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: segmentColor(s.segment) }} />
                  {s.segment}
                </div>
              ))}
            </div>
            <Link to="/segments" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
              Explore segments <ArrowRight size={14} />
            </Link>
          </div>
        </Card>
      </div>

      {/* findings */}
      <section>
        <h2 className="mb-4 text-lg font-semibold text-ink">Key findings</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {findings.map((f) => (
            <Link key={f.title} to={f.to} className="group flex gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/50">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <f.icon size={19} />
              </div>
              <div>
                <h3 className="font-semibold text-ink">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{f.text}</p>
              </div>
              <ArrowRight size={16} className="ml-auto shrink-0 self-center text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </section>

      {/* pipeline */}
      <section>
        <h2 className="mb-1 text-lg font-semibold text-ink">How the project works</h2>
        <p className="mb-4 text-sm text-ink-2">The seven activities from our project proposal — click any step to see its results.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {PIPELINE.map((s, i) => (
            <Link key={s.title} to={s.to} className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent/50">
              <div className="flex items-center justify-between">
                <s.icon size={18} className="text-accent" />
                <span className="tabular text-xs font-semibold text-ink-3">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="mt-3 text-[13.5px] font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">{s.text}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
