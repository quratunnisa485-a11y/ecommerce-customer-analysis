import { ExternalLink, FileSpreadsheet, Layers, CalendarRange, Rows3, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme } from '../lib/theme'
import { num, gbp, pct, dateLabel, titleCase } from '../lib/format'
import { PageHeader, Card, Stat, Insight, DataTable, Loading, ErrorBox, MiniBar } from '../components/ui'

const MEANING = {
  Invoice: 'Invoice number. Starts with “C” = cancellation, “A” = accounting adjustment',
  StockCode: 'Product code (5 digits, sometimes + letter). Other codes = postage, fees, adjustments',
  Description: 'Product name',
  Quantity: 'Units on this line (negative for cancellations)',
  InvoiceDate: 'Date and time of the transaction',
  Price: 'Unit price in pounds sterling (£)',
  'Customer ID': 'Unique customer number',
  Country: 'Country where the customer lives',
}

export default function Dataset() {
  const { data, ready, error } = useData('overview')
  const { p } = useTheme()
  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [ov] = data
  const raw = ov.raw
  const steps = ov.cleaning
  const finalSales = steps[steps.length - 2].rows
  const finalCustomer = steps[steps.length - 1].rows
  const missingCust = ov.quality.find((q) => q.issue.startsWith('Rows without Customer'))?.count

  const issues = ov.quality.filter((q) => q.issue !== 'Rows')

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Steps 1 & 2 · Data understanding and preparation" title="Dataset & Cleaning">
        Real-world data is messy. Before any analysis we studied every column and removed rows that would give wrong answers —
        here is exactly what we found and what we removed.
      </PageHeader>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Rows3} label="Raw rows" value={num(raw.rows)} note={`${raw.columns} columns`} />
        <Stat icon={Layers} label="Excel sheets" value={raw.sheets} note="2009–2010 and 2010–2011" />
        <Stat icon={CalendarRange} label="Time span" value="2 years" note={`${dateLabel(raw.start)} – ${dateLabel(raw.end)}`} />
        <Stat icon={CheckCircle2} label="Clean sales rows" value={num(finalSales)} note={`${pct(finalSales / raw.rows, 1)} of the raw data kept`} tone="good" />
      </section>

      <Card
        title="Source"
        right={
          <a
            href="https://archive.ics.uci.edu/dataset/502/online+retail+ii"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            UCI repository <ExternalLink size={14} />
          </a>
        }
      >
        <div className="flex gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <FileSpreadsheet size={20} />
          </div>
          <p className="text-[14px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Online Retail II</span> (UCI Machine Learning Repository) — every transaction of a
            UK-based, registered non-store online retailer between Dec 2009 and Dec 2011. The company mainly sells unique all-occasion
            giftware, and many of its customers are wholesalers. It covers{' '}
            <span className="text-ink">{num(raw.invoices)} invoices</span>, <span className="text-ink">{num(raw.products)} product codes</span>,{' '}
            <span className="text-ink">{num(raw.customers)} customers</span> and <span className="text-ink">{raw.countries} countries</span>.
          </p>
        </div>
      </Card>

      <Card title="Columns" subtitle="The 8 attributes in the dataset, with what we found in each">
        <DataTable
          rows={ov.columns}
          columns={[
            { key: 'name', label: 'Column', render: (r) => <span className="font-mono text-[12.5px] font-medium">{r.name}</span> },
            { key: 'meaning', label: 'Meaning', sortable: false, render: (r) => <span className="text-ink-2">{MEANING[r.name]}</span> },
            { key: 'dtype', label: 'Type', render: (r) => <span className="font-mono text-xs text-ink-2">{r.dtype}</span> },
            {
              key: 'missing',
              label: 'Missing',
              align: 'right',
              render: (r) => (r.missing ? <span className="font-medium text-bad">{num(r.missing)} ({pct(r.missing / raw.rows)})</span> : '0'),
            },
            { key: 'unique', label: 'Unique values', align: 'right', render: (r) => num(r.unique) },
            { key: 'example', label: 'Example', sortable: false, render: (r) => <span className="font-mono text-xs">{r.example.slice(0, 28)}</span> },
          ]}
        />
      </Card>

      <Card title="First rows of the raw data" subtitle="Exactly as they appear in the Excel file">
        <DataTable
          compact
          rows={ov.sample}
          columns={['Invoice', 'StockCode', 'Description', 'Quantity', 'InvoiceDate', 'Price', 'Customer ID', 'Country'].map((c) => ({
            key: c,
            label: c,
            sortable: false,
            align: ['Quantity', 'Price', 'Customer ID'].includes(c) ? 'right' : undefined,
            render: (r) => (c === 'Price' ? r[c].toFixed(2) : c === 'Description' ? titleCase(r[c]) : r[c]),
          }))}
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Data quality problems" subtitle="Number of raw rows affected by each issue">
          <div className="space-y-3">
            {issues.map((q) => (
              <div key={q.issue}>
                <div className="mb-1 flex justify-between gap-4 text-[13px]">
                  <span className="text-ink">{q.issue}</span>
                  <span className="tabular font-medium text-ink">{num(q.count)}</span>
                </div>
                <MiniBar value={q.count} max={Math.max(...issues.map((i) => i.count))} color={p.series[1]} />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Problems worth knowing about">
          <div className="space-y-4 text-[14px] leading-relaxed text-ink-2">
            <div className="flex gap-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-ink-3" />
              <p>
                <span className="font-semibold text-ink">The two sheets overlap.</span> Sheet 1 runs to{' '}
                {dateLabel(Object.values(ov.overlap.sheet_ranges)[0][1])} and Sheet 2 starts on{' '}
                {dateLabel(Object.values(ov.overlap.sheet_ranges)[1][0])}, so those days appear twice. Simply stacking the sheets would
                double-count them — removing exact duplicates fixes this.
              </p>
            </div>
            <div className="flex gap-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-ink-3" />
              <p>
                <span className="font-semibold text-ink">{pct(missingCust / raw.rows, 0)} of rows have no Customer ID.</span> They are real
                sales, so they stay in the sales trends, but they cannot be used for customer-level analysis.
              </p>
            </div>
            <div className="flex gap-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-ink-3" />
              <p>
                <span className="font-semibold text-ink">Cancelled orders hide in the data.</span> Removing “C” invoices is not enough —
                the original order stays. We matched each cancellation to the earlier purchase with the same customer, product and quantity
                and removed {num(ov.reversed_count)} such purchases, including the two largest orders in the dataset:
              </p>
            </div>
            <DataTable
              compact
              rows={ov.reversed_examples.slice(0, 3)}
              columns={[
                { key: 'Invoice', label: 'Invoice', sortable: false },
                { key: 'Description', label: 'Product', sortable: false, render: (r) => titleCase(r.Description) },
                { key: 'Quantity', label: 'Units', align: 'right', sortable: false, render: (r) => num(r.Quantity) },
                { key: 'value', label: 'Value', align: 'right', sortable: false, render: (r) => gbp(r.Quantity * r.Price) },
              ]}
            />
          </div>
        </Card>
      </div>

      <Card
        title="Cleaning pipeline"
        subtitle="Rows remaining after each step — the last bar is the data used for customer analysis and machine learning"
      >
        <ol className="space-y-3">
          {steps.map((s, i) => {
            const last = i === steps.length - 1
            const sales = i === steps.length - 2
            return (
              <li key={s.step} className="grid items-center gap-x-4 gap-y-1 md:grid-cols-[minmax(0,340px)_1fr_150px]">
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-ink-2">{i}</span>
                  <span className={last || sales ? 'font-semibold text-ink' : 'text-ink'}>{s.step}</span>
                </div>
                <div className="h-6 overflow-hidden rounded-md bg-surface-2">
                  <div
                    className="h-full rounded-md"
                    style={{ width: `${(s.rows / steps[0].rows) * 100}%`, background: last ? p.series[0] : sales ? p.series[2] : p.neutral }}
                  />
                </div>
                <div className="tabular text-right text-[13px]">
                  <span className="font-semibold text-ink">{num(s.rows)}</span>
                  <span className="ml-2 text-xs text-ink-2">{i > 0 ? `−${num(s.removed)}` : 'start'}</span>
                </div>
              </li>
            )
          })}
        </ol>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-ink-2">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.series[2] }} />Clean sales data (business trends)</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.series[0] }} />Customer-level data (RFM, segmentation, prediction)</span>
        </div>
      </Card>

      <Insight
        title="Result"
        action="Always check for duplicates, cancellations and non-product rows before trusting totals — skipping these steps would overstate revenue and distort customer spending."
      >
        <p>
          We keep <span className="font-semibold">{num(finalSales)}</span> valid sales lines for business trends, and{' '}
          <span className="font-semibold">{num(finalCustomer)}</span> lines from identified customers for customer analysis, segmentation and
          prediction. Postage, Amazon fees, bank charges, manual adjustments, test items and gift vouchers were removed because they are not
          product sales.
        </p>
      </Insight>
    </div>
  )
}
