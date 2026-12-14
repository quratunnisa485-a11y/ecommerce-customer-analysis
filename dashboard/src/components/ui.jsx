import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Lightbulb, Loader2, Table2, BarChart3 } from 'lucide-react'

export function PageHeader({ eyebrow, title, children, right }) {
  return (
    <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-2 text-xs font-semibold tracking-wider text-accent uppercase">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-ink md:text-3xl">{title}</h1>
        {children && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{children}</p>}
      </div>
      {right}
    </header>
  )
}

export function Card({ title, subtitle, right, children, className = '', pad = true }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}>
      {(title || right) && (
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

/** A chart card that can flip to a plain table (so no value is only readable from a tooltip). */
export function ChartCard({ title, subtitle, table, children, right, className = '' }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card
      title={title}
      subtitle={subtitle}
      className={className}
      right={
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {right}
          {table && (
            <button
              onClick={() => setAsTable((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs text-ink-2 hover:bg-surface-2 hover:text-ink"
              aria-label={asTable ? 'Show chart' : 'Show table'}
            >
              {asTable ? <BarChart3 size={14} /> : <Table2 size={14} />}
              {asTable ? 'Chart' : 'Table'}
            </button>
          )}
        </div>
      }
    >
      {asTable && table ? <DataTable {...table} compact /> : children}
    </Card>
  )
}

export function Stat({ label, value, note, icon: Icon, tone }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-center gap-2 text-[13px] text-ink-2">
        {Icon && <Icon size={15} className="text-ink-3" />}
        {label}
      </div>
      <div className={`mt-2 text-2xl font-semibold tracking-tight ${tone === 'good' ? 'text-good' : 'text-ink'}`}>{value}</div>
      {note && <div className="mt-1 text-xs leading-snug text-ink-2">{note}</div>}
    </div>
  )
}

export function Insight({ title = 'What this tells us', children, action }) {
  return (
    <div className="rounded-xl border border-accent/25 bg-accent-soft p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Lightbulb size={16} className="text-accent" /> {title}
      </div>
      <div className="mt-2 space-y-2 text-[14px] leading-relaxed text-ink">{children}</div>
      {action && (
        <p className="mt-3 border-t border-accent/20 pt-3 text-[14px] leading-relaxed text-ink">
          <span className="font-semibold">Business action: </span>
          {action}
        </p>
      )}
    </div>
  )
}

export function Segmented({ options, value, onChange, size = 'md' }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5" role="tablist">
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value
        const label = typeof o === 'string' ? o : o.label
        const on = v === value
        return (
          <button
            key={v}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(v)}
            className={`rounded-md font-medium transition-colors ${size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-[13px]'} ${
              on ? 'bg-surface text-ink shadow-sm' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export function Badge({ color, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-medium whitespace-nowrap text-ink">
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  )
}

export function Legend({ items }) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span
            className={it.line ? 'h-0.5 w-4 rounded' : 'h-2.5 w-2.5 rounded-sm'}
            style={{ background: it.dashed ? 'transparent' : it.color, borderTop: it.dashed ? `2px dashed ${it.color}` : undefined }}
          />
          {it.label}
        </span>
      ))}
    </div>
  )
}

export function Loading() {
  return (
    <div className="flex h-[60vh] items-center justify-center gap-2 text-sm text-ink-2">
      <Loader2 className="animate-spin" size={18} /> Loading data…
    </div>
  )
}

export function ErrorBox({ message }) {
  return (
    <div className="rounded-xl border border-bad/40 bg-surface p-6 text-sm text-ink">
      <p className="font-semibold text-bad">Data could not be loaded</p>
      <p className="mt-1 text-ink-2">{message}. Run the Jupyter notebook first so it writes the JSON files to dashboard/public/data/.</p>
    </div>
  )
}

/** Tooltip used by every Recharts chart. `rows` = [{label, value, color}] */
export function TooltipBox({ title, rows }) {
  return (
    <div className="min-w-[160px] rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      {title && <div className="mb-1.5 font-semibold text-ink">{title}</div>}
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-ink-2">
            {r.color && <span className="h-2 w-2 rounded-sm" style={{ background: r.color }} />}
            {r.label}
          </span>
          <span className="tabular font-medium text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

/** Generic sortable, paginated table. columns: [{key, label, align, render, sortable}] */
export function DataTable({ columns, rows, pageSize = 0, compact = false, onRowClick, activeKey, rowKey, initialSort }) {
  const [sort, setSort] = useState(initialSort || null)
  const [page, setPage] = useState(0)

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    const get = col?.sortValue || ((r) => r[sort.key])
    return [...rows].sort((a, b) => {
      const x = get(a), y = get(b)
      const cmp = typeof x === 'string' ? x.localeCompare(y) : x - y
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [rows, sort, columns])

  const pages = pageSize ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1
  const current = Math.min(page, pages - 1)
  const visible = pageSize ? sorted.slice(current * pageSize, current * pageSize + pageSize) : sorted

  const toggle = (key) =>
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }))

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-line">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`px-3 ${compact ? 'py-2' : 'py-2.5'} text-xs font-medium whitespace-nowrap text-ink-2 ${c.align === 'right' ? 'text-right' : ''}`}
                >
                  {c.sortable === false ? (
                    c.label
                  ) : (
                    <button onClick={() => toggle(c.key)} className="inline-flex items-center gap-1 hover:text-ink">
                      {c.label}
                      {sort?.key === c.key && (sort.dir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />)}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => {
              const k = rowKey ? rowKey(r) : i
              return (
                <tr
                  key={k}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={`border-b border-line/70 last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-surface-2' : ''} ${
                    activeKey != null && activeKey === k ? 'bg-accent-soft' : ''
                  }`}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-3 ${compact ? 'py-1.5' : 'py-2'} text-ink ${c.align === 'right' ? 'tabular text-right whitespace-nowrap' : ''}`}
                    >
                      {c.render ? c.render(r) : r[c.key]}
                    </td>
                  ))}
                </tr>
              )
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-ink-2">
                  No matching rows
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pageSize > 0 && sorted.length > pageSize && (
        <div className="mt-3 flex items-center justify-between text-xs text-ink-2">
          <span className="tabular">
            {(current * pageSize + 1).toLocaleString()}–{Math.min(sorted.length, (current + 1) * pageSize).toLocaleString()} of{' '}
            {sorted.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              className="rounded-md border border-line p-1 hover:bg-surface-2 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="tabular px-2">
              {current + 1} / {pages}
            </span>
            <button
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
              className="rounded-md border border-line p-1 hover:bg-surface-2 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Thin horizontal bar used inside tables and cards. */
export function MiniBar({ value, max, color }) {
  return (
    <div className="h-1.5 w-full min-w-[60px] overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full" style={{ width: `${Math.max(1, (value / max) * 100)}%`, background: color || 'var(--accent)' }} />
    </div>
  )
}
