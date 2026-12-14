import { useState } from 'react'
import { useTheme, rampColor, mix } from '../lib/theme'
import { TooltipBox } from './ui'

/** Shared axis / grid styling so every chart looks the same. */
export function useAxis() {
  const { p } = useTheme()
  const tick = { fill: p.tick, fontSize: 11 }
  return {
    grid: { stroke: p.grid, strokeWidth: 1, vertical: false },
    gridV: { stroke: p.grid, strokeWidth: 1, horizontal: false },
    x: { tick, axisLine: { stroke: p.axis }, tickLine: false, tickMargin: 8 },
    y: { tick, axisLine: false, tickLine: false, tickMargin: 6, width: 56 },
    cursor: { fill: p.cursor },
    lineCursor: { stroke: p.axis, strokeWidth: 1 },
    p,
  }
}

/** Recharts `content` adapter → our TooltipBox. format(value, name, payload) returns a string. */
export function makeTooltip({ title, rows }) {
  return function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null
    const datum = payload[0].payload
    return <TooltipBox title={title ? title(label, datum) : label} rows={rows(payload, datum)} />
  }
}

/**
 * Grid heatmap (rows × columns) drawn with plain HTML so it is easy to read and explain.
 * values[r][c]; colour = sequential ramp (or diverging when `diverging` is set).
 */
export function Heatmap({ rows, cols, values, format, colLabel = (c) => c, rowLabel = (r) => r, diverging = false, cellHeight = 30, showValues = false, minWidth = 520 }) {
  const { p } = useTheme()
  const [hover, setHover] = useState(null)
  const flat = values.flat()
  const max = Math.max(...flat.map(Math.abs))

  const colorOf = (v) => {
    if (diverging) {
      const t = Math.max(-1, Math.min(1, v / (max || 1)))
      return t >= 0 ? mix(p.diverging.mid, p.diverging.pos, t) : mix(p.diverging.mid, p.diverging.neg, -t)
    }
    return v === 0 ? p.surface === '#ffffff' ? '#f6f7f9' : '#1f1f1f' : rampColor(p.ramp, v / max)
  }
  const inkOn = (v) => {
    if (diverging) return Math.abs(v / (max || 1)) > 0.55 ? '#ffffff' : p.ink
    return v / max > 0.55 ? '#ffffff' : p.ink
  }

  return (
    <div className="relative overflow-x-auto">
      <div
        className="grid gap-[2px]"
        style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0, 1fr))`, minWidth }}
        onMouseLeave={() => setHover(null)}
      >
        <div />
        {cols.map((c) => (
          <div key={c} className="pb-1 text-center text-[11px] text-ink-2">
            {colLabel(c)}
          </div>
        ))}
        {rows.map((r, ri) => [
          <div key={`l${r}`} className="flex items-center pr-3 text-xs whitespace-nowrap text-ink-2">
            {rowLabel(r)}
          </div>,
          ...cols.map((c, ci) => {
            const v = values[ri][ci]
            return (
              <div
                key={`${r}-${c}`}
                onMouseEnter={() => setHover({ r, c, v, ri, ci })}
                className="flex items-center justify-center rounded-[3px] text-[11px] font-medium transition-[outline]"
                style={{
                  height: cellHeight,
                  background: colorOf(v),
                  color: inkOn(v),
                  outline: hover?.ri === ri && hover?.ci === ci ? `2px solid ${p.ink}` : 'none',
                  outlineOffset: -1,
                }}
              >
                {showValues ? format(v) : ''}
              </div>
            )
          }),
        ])}
      </div>
      <div className="mt-3 flex min-h-[24px] flex-wrap items-center justify-between gap-3 text-xs text-ink-2">
        <span>
          {hover ? (
            <>
              <span className="font-medium text-ink">
                {rowLabel(hover.r)} · {colLabel(hover.c)}
              </span>{' '}
              — {format(hover.v)}
            </>
          ) : (
            'Hover a cell to see its value'
          )}
        </span>
        {!diverging ? (
          <span className="flex items-center gap-2">
            Low
            <span className="h-2 w-28 rounded-full" style={{ background: `linear-gradient(90deg, ${p.ramp.join(',')})` }} />
            High
          </span>
        ) : (
          <span className="flex items-center gap-2">
            −1
            <span
              className="h-2 w-28 rounded-full"
              style={{ background: `linear-gradient(90deg, ${p.diverging.neg}, ${p.diverging.mid}, ${p.diverging.pos})` }}
            />
            +1
          </span>
        )}
      </div>
    </div>
  )
}

/** 100% stacked horizontal bar ("tall segmented bar") for part-to-whole with ≤ 6 parts. */
export function SegmentedBar({ label, parts, format }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-medium text-ink-2">{label}</div>
      <div className="flex h-9 w-full gap-[2px] overflow-hidden rounded-md">
        {parts.map((pt) => (
          <div
            key={pt.label}
            title={`${pt.label}: ${format(pt.value)}`}
            className="flex items-center justify-center text-xs font-semibold whitespace-nowrap"
            style={{ width: `${pt.value * 100}%`, background: pt.color, color: pt.ink || '#fff' }}
          >
            {pt.value > 0.07 ? format(pt.value) : ''}
          </div>
        ))}
      </div>
    </div>
  )
}
