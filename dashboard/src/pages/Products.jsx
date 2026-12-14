import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts'
import { Search } from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme } from '../lib/theme'
import { gbp, gbpCompact, num, pct, compact, titleCase } from '../lib/format'
import { PageHeader, Card, ChartCard, Insight, Segmented, DataTable, Loading, ErrorBox, TooltipBox, Stat, MiniBar } from '../components/ui'
import { useAxis } from '../components/charts'

export default function Products() {
  const { data, ready, error } = useData('products', 'countries', 'overview')
  const { p } = useTheme()
  const ax = useAxis()
  const [rank, setRank] = useState('revenue')
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('intl')

  const allProducts = useMemo(() => {
    if (!ready) return []
    return data[0].all.map(([code, product, revenue, quantity, orders, customers, price]) => ({ code, product, revenue, quantity, orders, customers, price }))
  }, [ready, data])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? allProducts.filter((r) => r.product.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)) : allProducts
  }, [allProducts, query])

  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [pr, countries, ov] = data
  const top = (rank === 'revenue' ? pr.top_revenue : pr.top_quantity).map((d) => ({ ...d, name: titleCase(d.product) }))
  const uk = countries.find((c) => c.country === 'United Kingdom')
  const intl = countries.filter((c) => c.country !== 'United Kingdom' && c.country !== 'Unspecified')
  const shownCountries = (region === 'intl' ? intl : countries).slice(0, 12)
  const maxCountryRev = countries[0].revenue

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Step 3 · Exploratory data analysis" title="Products & Markets">
        What sells, at what price, in what quantities — and where the customers are.
      </PageHeader>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Products sold" value={num(ov.kpis.products)} note="different stock codes" />
        <Stat label="Top 10% of products" value={pct(ov.share_top_10pct_products, 0)} note="of all revenue" />
        <Stat label="Median order value" value={gbp(ov.kpis.median_order_value)} note={`mean ${gbp(ov.kpis.avg_order_value)}`} />
        <Stat label="UK share of revenue" value={pct(uk.share, 0)} note={`${countries.length} countries in total`} />
      </section>

      <ChartCard
        title={rank === 'revenue' ? 'Top 15 products by revenue' : 'Top 15 products by units sold'}
        subtitle="Home décor, party and storage items dominate"
        right={<Segmented size="sm" value={rank} onChange={setRank} options={[{ value: 'revenue', label: 'By revenue' }, { value: 'quantity', label: 'By units' }]} />}
        table={{
          rows: top,
          columns: [
            { key: 'name', label: 'Product' },
            { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => gbp(r.revenue) },
            { key: 'quantity', label: 'Units', align: 'right', render: (r) => num(r.quantity) },
            { key: 'customers', label: 'Customers', align: 'right', render: (r) => num(r.customers) },
            { key: 'price', label: 'Median price', align: 'right', render: (r) => gbp(r.price, 2) },
          ],
        }}
      >
        <ResponsiveContainer width="100%" height={470}>
          <BarChart data={top} layout="vertical" margin={{ top: 0, right: 64, left: 8, bottom: 0 }} barCategoryGap={5}>
            <CartesianGrid {...ax.gridV} />
            <XAxis type="number" {...ax.x} tickFormatter={rank === 'revenue' ? gbpCompact : compact} />
            <YAxis type="category" dataKey="name" {...ax.y} width={250} tick={{ ...ax.y.tick, fill: p.ink }} />
            <Tooltip
              cursor={ax.cursor}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload
                return (
                  <TooltipBox
                    title={d.name}
                    rows={[
                      { label: 'Revenue', value: gbp(d.revenue), color: rank === 'revenue' ? p.series[0] : undefined },
                      { label: 'Units sold', value: num(d.quantity), color: rank === 'quantity' ? p.series[0] : undefined },
                      { label: 'Orders', value: num(d.orders) },
                      { label: 'Customers', value: num(d.customers) },
                      { label: 'Median price', value: gbp(d.price, 2) },
                    ]}
                  />
                )
              }}
            />
            <Bar dataKey={rank} fill={p.series[0]} radius={[0, 4, 4, 0]} maxBarSize={22}>
              <LabelList dataKey={rank} position="right" formatter={rank === 'revenue' ? gbpCompact : compact} style={{ fill: p.tick, fontSize: 11 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Revenue by unit price"
          subtitle="Cheap items (£1–5) bring in most of the money"
          table={{ rows: pr.price_bands, columns: [{ key: 'band', label: 'Unit price', sortable: false }, { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => gbp(r.revenue) }] }}
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={pr.price_bands} margin={{ top: 16, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="band" {...ax.x} />
              <YAxis {...ax.y} tickFormatter={gbpCompact} />
              <Tooltip cursor={ax.cursor} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={`Unit price ${payload[0].payload.band}`} rows={[{ label: 'Revenue', value: gbp(payload[0].payload.revenue), color: p.series[0] }]} /> : null)} />
              <Bar dataKey="revenue" fill={p.series[0]} radius={[4, 4, 0, 0]} maxBarSize={48}>
                <LabelList dataKey="revenue" position="top" formatter={gbpCompact} style={{ fill: p.tick, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="How big are orders?"
          subtitle="Number of orders by total order value"
          table={{ rows: pr.order_value_hist, columns: [{ key: 'bin', label: 'Order value', sortable: false }, { key: 'orders', label: 'Orders', align: 'right', render: (r) => num(r.orders) }] }}
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={pr.order_value_hist} margin={{ top: 16, right: 8, left: 4, bottom: 0 }} barCategoryGap={2}>
              <CartesianGrid {...ax.grid} />
              <XAxis dataKey="bin" {...ax.x} interval={0} tick={{ ...ax.x.tick, fontSize: 10 }} />
              <YAxis {...ax.y} tickFormatter={compact} />
              <Tooltip cursor={ax.cursor} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={`Order value ${payload[0].payload.bin}`} rows={[{ label: 'Orders', value: num(payload[0].payload.orders), color: p.series[0] }]} /> : null)} />
              <Bar dataKey="orders" fill={p.series[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Card
        title="Product catalogue"
        subtitle={`All ${num(allProducts.length)} products — search by name or code, click a column to sort`}
        right={
          <label className="relative block">
            <Search size={15} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. heart, lantern, 85123A"
              className="w-64 rounded-lg border border-line bg-surface py-1.5 pr-3 pl-8 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-accent"
            />
          </label>
        }
      >
        <DataTable
          key={query}
          rows={filtered}
          pageSize={12}
          rowKey={(r) => r.code}
          columns={[
            { key: 'code', label: 'Code', render: (r) => <span className="font-mono text-xs text-ink-2">{r.code}</span> },
            { key: 'product', label: 'Product', render: (r) => titleCase(r.product) },
            { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => gbp(r.revenue) },
            { key: 'quantity', label: 'Units', align: 'right', render: (r) => num(r.quantity) },
            { key: 'orders', label: 'Orders', align: 'right', render: (r) => num(r.orders) },
            { key: 'customers', label: 'Customers', align: 'right', render: (r) => num(r.customers) },
            { key: 'price', label: 'Median price', align: 'right', render: (r) => gbp(r.price, 2) },
          ]}
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-5">
        <ChartCard
          className="xl:col-span-3"
          title={region === 'intl' ? 'Top international markets' : 'Top markets (incl. UK)'}
          subtitle={region === 'intl' ? 'UK excluded so the other countries are visible' : `The UK alone is ${pct(uk.share, 0)} of revenue`}
          right={<Segmented size="sm" value={region} onChange={setRegion} options={[{ value: 'intl', label: 'Without UK' }, { value: 'all', label: 'With UK' }]} />}
        >
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={shownCountries} layout="vertical" margin={{ top: 0, right: 60, left: 8, bottom: 0 }} barCategoryGap={5}>
              <CartesianGrid {...ax.gridV} />
              <XAxis type="number" {...ax.x} tickFormatter={gbpCompact} />
              <YAxis type="category" dataKey="country" {...ax.y} width={110} tick={{ ...ax.y.tick, fill: p.ink }} />
              <Tooltip
                cursor={ax.cursor}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0].payload
                  return <TooltipBox title={d.country} rows={[{ label: 'Revenue', value: gbp(d.revenue), color: p.series[0] }, { label: 'Share', value: pct(d.share, 2) }, { label: 'Customers', value: num(d.customers) }, { label: 'Orders', value: num(d.orders) }]} />
                }}
              />
              <Bar dataKey="revenue" fill={p.series[0]} radius={[0, 4, 4, 0]} maxBarSize={22}>
                <LabelList dataKey="revenue" position="right" formatter={gbpCompact} style={{ fill: p.tick, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <Card className="xl:col-span-2" title="All countries" subtitle="Click a column to sort" pad>
          <div className="max-h-[400px] overflow-y-auto">
            <DataTable
              compact
              rows={countries}
              rowKey={(r) => r.country}
              columns={[
                { key: 'country', label: 'Country' },
                { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => gbpCompact(r.revenue) },
                { key: 'share', label: 'Share', align: 'right', render: (r) => <div className="flex items-center justify-end gap-2"><span className="w-12">{pct(r.share)}</span><div className="w-14"><MiniBar value={Math.sqrt(r.revenue)} max={Math.sqrt(maxCountryRev)} /></div></div> },
                { key: 'customers', label: 'Customers', align: 'right', render: (r) => num(r.customers) },
              ]}
            />
          </div>
        </Card>
      </div>

      <Insight
        action={`Promote the best sellers in bundles and keep them always in stock; use the strongest foreign markets (${intl
          .slice(0, 4)
          .map((c) => c.country)
          .join(', ')}) to test international marketing.`}
      >
        <p>
          Revenue is concentrated in a small catalogue core: the top 10% of products bring in{' '}
          <span className="font-semibold">{pct(ov.share_top_10pct_products, 0)}</span> of revenue. Items are cheap (most revenue comes from
          products priced £1–5) but customers buy them in bulk — a typical order contains about{' '}
          {Math.round(ov.kpis.avg_products_per_order)} different products and is worth {gbp(ov.kpis.median_order_value)} (median).
        </p>
        <p>
          The business is overwhelmingly British ({pct(uk.share, 0)} of revenue). The biggest foreign markets are{' '}
          {intl.slice(0, 4).map((c) => c.country).join(', ')} — all close European neighbours.
        </p>
      </Insight>
    </div>
  )
}
