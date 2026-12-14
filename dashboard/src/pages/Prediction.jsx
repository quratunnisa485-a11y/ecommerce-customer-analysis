import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Label, LabelList } from 'recharts'
import { Trophy, Target, PoundSterling, Users, CalendarClock } from 'lucide-react'
import { useData } from '../lib/data'
import { useTheme } from '../lib/theme'
import { gbp, gbpCompact, num, pct, dateLabel } from '../lib/format'
import { PageHeader, Card, ChartCard, Insight, Legend, Loading, ErrorBox, TooltipBox, Stat, DataTable } from '../components/ui'
import { useAxis } from '../components/charts'

export const FEATURE_LABELS = {
  recency: 'Days since last order',
  tenure: 'Days since first order',
  frequency: 'Number of orders',
  monetary: 'Total spend so far',
  avg_order_value: 'Average order value',
  max_order_value: 'Largest single order',
  spend_last_90d: 'Spend in last 90 days',
  orders_last_90d: 'Orders in last 90 days',
  spend_last_180d: 'Spend in last 180 days',
  orders_last_180d: 'Orders in last 180 days',
  spend_last_365d: 'Spend in last 365 days',
  orders_last_365d: 'Orders in last 365 days',
  spend_same_period_last_year: 'Spend in same season last year',
  unique_products: 'Different products bought',
  avg_days_between_orders: 'Avg days between orders',
  'country_United Kingdom': 'Country: United Kingdom',
  country_Germany: 'Country: Germany',
  country_France: 'Country: France',
  country_EIRE: 'Country: EIRE (Ireland)',
  country_Other: 'Country: other',
}

const MODEL_COLORS = { 'Logistic Regression': 0, 'Linear Regression': 0, 'Random Forest': 1, 'Gradient Boosting': 2 }

function Timeline({ rows }) {
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <div key={r.title}>
          <div className="mb-1.5 text-[13px] font-medium text-ink">{r.title}</div>
          <div className="flex h-10 gap-[2px] overflow-hidden rounded-md text-xs font-medium">
            {r.parts.map((pt) => (
              <div
                key={pt.label}
                className="flex items-center justify-center px-2 text-center leading-tight"
                style={{ flex: pt.flex, background: pt.bg, color: pt.ink, border: pt.dashed ? `2px dashed ${pt.border}` : undefined }}
              >
                {pt.label}
              </div>
            ))}
          </div>
          {/* date labels sit exactly under the boundaries between the coloured parts */}
          <div className="relative mt-1 h-4 text-[11px] text-ink-2">
            {r.ticks.map((t, i) => {
              const total = r.parts.reduce((s, pt) => s + pt.flex, 0)
              const at = i === 0 ? 0 : i === r.ticks.length - 1 ? 1 : r.parts.slice(0, i).reduce((s, pt) => s + pt.flex, 0) / total
              const shift = i === 0 ? '0' : i === r.ticks.length - 1 ? '-100%' : '-50%'
              return (
                <span key={t} className="absolute whitespace-nowrap" style={{ left: `${at * 100}%`, transform: `translateX(${shift})` }}>
                  {t}
                </span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Prediction() {
  const { data, ready, error } = useData('prediction', 'segments')
  const { p, segmentColor } = useTheme()
  const ax = useAxis()
  if (error) return <ErrorBox message={error} />
  if (!ready) return <Loading />
  const [pr, sg] = data
  const st = pr.setup
  const bestC = pr.classification.find((c) => c.model === pr.best_classifier)
  const bestR = pr.regression.find((c) => c.model === pr.best_regressor)
  const baseC = pr.classification[0]
  const baseR = pr.regression[0]
  const cm = pr.confusion
  const cmTotal = cm.tn + cm.fp + cm.fn + cm.tp
  const importance = pr.importance.slice(0, 10).map((d) => ({ ...d, label: FEATURE_LABELS[d.feature] || d.feature }))
  const avp = pr.actual_vs_predicted.map((d) => ({ actual: Math.max(d.actual, 1), predicted: Math.max(d.predicted, 1), rawA: d.actual, rawP: d.predicted }))
  const forecastBySegment = sg.profiles.map((s) => ({ segment: s.segment, spend: s.predicted_spend, prob: s.buy_probability }))
  const color = (m) => (m.startsWith('Baseline') ? p.neutral : p.series[MODEL_COLORS[m]])

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Step 6 · Supervised machine learning" title="Spending Prediction">
        Can past behaviour predict the future? We trained models to answer two questions about every customer for the next 3 months:{' '}
        <span className="text-ink">Will they buy?</span> and <span className="text-ink">How much will they spend?</span>
      </PageHeader>

      <Card title="How we tested the models — without cheating" subtitle="The models only see the past; they are judged on what really happened next">
        <Timeline
          rows={[
            {
              title: '1 · Evaluation: train and test on a period whose outcome we know',
              parts: [
                { label: `Features: customer history up to ${dateLabel(st.cutoff)}`, flex: 21, bg: p.series[0], ink: '#fff' },
                { label: 'Target: real spend in next 3 months', flex: 3, bg: p.series[1], ink: '#fff' },
              ],
              ticks: ['Dec 2009', dateLabel(st.cutoff), dateLabel(pr.setup.target_end)],
            },
            {
              title: '2 · Forecast: re-train on the same winter season a year earlier, then predict the unknown future',
              parts: [
                { label: 'All history up to end of data', flex: 24, bg: p.series[0], ink: '#fff' },
                { label: 'Forecast', flex: 3, bg: 'transparent', ink: p.ink, dashed: true, border: p.series[1] },
              ],
              ticks: ['Dec 2009', dateLabel(st.forecast_from), dateLabel(st.forecast_to)],
            },
          ]}
        />
        <div className="mt-5 grid gap-4 text-[13px] leading-relaxed text-ink-2 md:grid-cols-3">
          <p>
            <span className="font-semibold text-ink">{num(st.customers)} customers</span> had bought before {dateLabel(st.cutoff)}. Of them,{' '}
            {pct(st.buy_rate, 0)} bought again in the following 3 months.
          </p>
          <p>
            <span className="font-semibold text-ink">{st.features.length} features</span> per customer (recency, frequency, spend in recent
            windows, same-season spend last year, country — one-hot encoded). Features are log-transformed and scaled.
          </p>
          <p>
            <span className="font-semibold text-ink">80 / 20 split:</span> {num(st.train)} customers to train, {num(st.test)} held back to test.
            Every score below is measured on the test customers only.
          </p>
        </div>
      </Card>

      {/* ---------- classification ---------- */}
      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-ink">Question 1 · Will the customer buy again in the next 3 months?</h2>
          <p className="mt-1 text-sm text-ink-2">Classification — the model outputs a probability between 0 and 1.</p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat icon={Trophy} label="Best model" value={pr.best_classifier} />
          <Stat icon={Target} label="Accuracy" value={pct(bestC.accuracy, 1)} note={`baseline ${pct(baseC.accuracy, 0)} (always “no”)`} tone="good" />
          <Stat label="ROC AUC" value={bestC.roc_auc.toFixed(3)} note="0.5 = guessing, 1.0 = perfect" tone="good" />
          <Stat label="Precision / Recall" value={`${pct(bestC.precision, 0)} / ${pct(bestC.recall, 0)}`} note="of predicted buyers / of real buyers" />
        </div>

        <div className="grid gap-6 xl:grid-cols-5">
          <Card className="xl:col-span-3" title="Model comparison" subtitle="Scores on the test customers — best model highlighted">
            <DataTable
              rows={pr.classification}
              rowKey={(r) => r.model}
              activeKey={pr.best_classifier}
              columns={[
                { key: 'model', label: 'Model', sortable: false, render: (r) => <span className="flex items-center gap-2 font-medium"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: color(r.model) }} />{r.model}</span> },
                { key: 'accuracy', label: 'Accuracy', align: 'right', render: (r) => pct(r.accuracy) },
                { key: 'precision', label: 'Precision', align: 'right', render: (r) => pct(r.precision) },
                { key: 'recall', label: 'Recall', align: 'right', render: (r) => pct(r.recall) },
                { key: 'f1', label: 'F1', align: 'right', render: (r) => r.f1.toFixed(3) },
                { key: 'roc_auc', label: 'ROC AUC', align: 'right', render: (r) => r.roc_auc.toFixed(3) },
              ]}
            />
            <dl className="mt-4 grid gap-3 text-xs leading-relaxed text-ink-2 sm:grid-cols-2">
              <div><dt className="inline font-semibold text-ink">Accuracy — </dt><dd className="inline">share of all customers predicted correctly.</dd></div>
              <div><dt className="inline font-semibold text-ink">Precision — </dt><dd className="inline">of customers we said would buy, how many did.</dd></div>
              <div><dt className="inline font-semibold text-ink">Recall — </dt><dd className="inline">of customers who did buy, how many we found.</dd></div>
              <div><dt className="inline font-semibold text-ink">ROC AUC — </dt><dd className="inline">chance the model ranks a real buyer above a non-buyer.</dd></div>
            </dl>
          </Card>

          <Card className="xl:col-span-2" title="Confusion matrix" subtitle={`${pr.best_classifier}, ${num(cmTotal)} test customers`}>
            <div className="grid grid-cols-[auto_1fr_1fr] gap-[3px] text-center text-[13px]">
              <div />
              <div className="pb-1 text-xs text-ink-2">Predicted: no</div>
              <div className="pb-1 text-xs text-ink-2">Predicted: yes</div>
              {[
                ['Actual: no', [cm.tn, 'correct', true], [cm.fp, 'false alarm', false]],
                ['Actual: yes', [cm.fn, 'missed', false], [cm.tp, 'correct', true]],
              ].map(([rowLabel, ...cells]) => [
                <div key={rowLabel} className="flex items-center pr-3 text-xs whitespace-nowrap text-ink-2">{rowLabel}</div>,
                ...cells.map(([v, note, good]) => (
                  <div key={rowLabel + note} className="rounded-md py-6" style={{ background: good ? p.series[0] : p.surface === '#ffffff' ? '#eef0f3' : '#262626', color: good ? '#fff' : p.ink }}>
                    <div className="text-2xl font-semibold">{num(v)}</div>
                    <div className="text-xs opacity-80">{note}</div>
                  </div>
                )),
              ])}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-ink-2">
              {num(cm.tn + cm.tp)} of {num(cmTotal)} customers ({pct((cm.tn + cm.tp) / cmTotal, 0)}) are classified correctly.
            </p>
          </Card>
        </div>

        <ChartCard title="ROC curves" subtitle="The further a curve bends towards the top-left, the better the model separates buyers from non-buyers">
          <Legend items={Object.keys(pr.roc).map((m) => ({ label: `${m} (AUC ${pr.classification.find((c) => c.model === m).roc_auc.toFixed(3)})`, color: color(m), line: true }))} />
          <ResponsiveContainer width="100%" height={300}>
            <LineChart margin={{ top: 8, right: 16, left: 4, bottom: 18 }}>
              <CartesianGrid {...ax.grid} vertical />
              <XAxis type="number" dataKey="fpr" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} {...ax.x}>
                <Label value="False positive rate (non-buyers wrongly flagged)" position="bottom" offset={2} style={{ fill: p.tick, fontSize: 11 }} />
              </XAxis>
              <YAxis type="number" dataKey="tpr" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} {...ax.y} width={40} />
              <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke={p.axis} />
              <Tooltip
                cursor={ax.lineCursor}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox title="ROC point" rows={payload.map((pl) => ({ label: pl.name, value: `TPR ${pl.payload.tpr.toFixed(2)} · FPR ${pl.payload.fpr.toFixed(2)}`, color: pl.color }))} />
                  ) : null
                }
              />
              {Object.entries(pr.roc).map(([m, pts]) => (
                <Line key={m} name={m} data={pts} dataKey="tpr" type="linear" stroke={color(m)} strokeWidth={2} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ---------- regression ---------- */}
      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-ink">Question 2 · How much will the customer spend in the next 3 months?</h2>
          <p className="mt-1 text-sm text-ink-2">Regression — the model outputs an amount in pounds (customers who don’t buy count as £0).</p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat icon={Trophy} label="Best model" value={pr.best_regressor} />
          <Stat label="R² (variance explained)" value={bestR.r2.toFixed(2)} note={`baseline ${baseR.r2.toFixed(2)}`} tone="good" />
          <Stat label="Mean absolute error" value={gbp(bestR.mae)} note={`baseline ${gbp(baseR.mae)}`} />
          <Stat label="Predicted ÷ actual total" value={`${bestR.total_ratio.toFixed(2)}×`} note="1.00 = total spend predicted exactly" />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Model comparison" subtitle="Baseline = “they will spend the same as in the last 90 days”">
            <DataTable
              rows={pr.regression}
              rowKey={(r) => r.model}
              activeKey={pr.best_regressor}
              columns={[
                { key: 'model', label: 'Model', sortable: false, render: (r) => <span className="flex items-center gap-2 font-medium"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: color(r.model) }} />{r.model}</span> },
                { key: 'mae', label: 'MAE', align: 'right', render: (r) => gbp(r.mae) },
                { key: 'rmse', label: 'RMSE', align: 'right', render: (r) => gbp(r.rmse) },
                { key: 'r2', label: 'R²', align: 'right', render: (r) => r.r2.toFixed(2) },
                { key: 'total_ratio', label: 'Total ratio', align: 'right', render: (r) => `${r.total_ratio.toFixed(2)}×` },
              ]}
            />
            <dl className="mt-4 space-y-1.5 text-xs leading-relaxed text-ink-2">
              <div><dt className="inline font-semibold text-ink">MAE — </dt><dd className="inline">average size of the error per customer, in £ (lower is better).</dd></div>
              <div><dt className="inline font-semibold text-ink">RMSE — </dt><dd className="inline">like MAE but punishes big mistakes more (lower is better).</dd></div>
              <div><dt className="inline font-semibold text-ink">R² — </dt><dd className="inline">share of the differences between customers the model explains (1 = perfect, 0 = no better than the average).</dd></div>
            </dl>
            <p className="mt-3 rounded-lg bg-surface-2 p-3 text-xs leading-relaxed text-ink-2">
              Linear Regression struggles here because spending is very uneven and not a straight-line function of the features; tree-based models
              (Random Forest, Gradient Boosting) capture these non-linear patterns much better.
            </p>
          </Card>

          <ChartCard
            title="What drives the prediction?"
            subtitle={`Feature importance in the ${pr.best_regressor} model (top 10)`}
            table={{ rows: pr.importance.map((d) => ({ ...d, label: FEATURE_LABELS[d.feature] || d.feature })), columns: [{ key: 'label', label: 'Feature' }, { key: 'importance', label: 'Importance', align: 'right', render: (r) => pct(r.importance, 1) }] }}
          >
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={importance} layout="vertical" margin={{ top: 0, right: 48, left: 8, bottom: 0 }} barCategoryGap={4}>
                <CartesianGrid {...ax.gridV} />
                <XAxis type="number" {...ax.x} tickFormatter={(v) => pct(v, 0)} />
                <YAxis type="category" dataKey="label" {...ax.y} width={190} tick={{ ...ax.y.tick, fill: p.ink }} />
                <Tooltip cursor={ax.cursor} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={payload[0].payload.label} rows={[{ label: 'Importance', value: pct(payload[0].payload.importance, 1), color: p.series[0] }]} /> : null)} />
                <Bar dataKey="importance" fill={p.series[0]} radius={[0, 4, 4, 0]} maxBarSize={20}>
                  <LabelList dataKey="importance" position="right" formatter={(v) => pct(v, 0)} style={{ fill: p.tick, fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <ChartCard title="Actual vs predicted spend" subtitle={`${num(avp.length)} test customers, log scales. Points on the diagonal line are perfect predictions; £0 is drawn at £1.`}>
          <ResponsiveContainer width="100%" height={380}>
            <ScatterChart margin={{ top: 8, right: 16, left: 8, bottom: 20 }}>
              <CartesianGrid {...ax.grid} vertical />
              <XAxis type="number" dataKey="actual" scale="log" domain={[1, 100000]} ticks={[1, 10, 100, 1000, 10000, 100000]} allowDataOverflow tickFormatter={gbpCompact} {...ax.x}>
                <Label value="Actual spend in the 3 months" position="bottom" offset={4} style={{ fill: p.tick, fontSize: 11 }} />
              </XAxis>
              <YAxis type="number" dataKey="predicted" scale="log" domain={[1, 100000]} ticks={[1, 10, 100, 1000, 10000, 100000]} allowDataOverflow tickFormatter={gbpCompact} {...ax.y} />
              <ZAxis range={[26, 26]} />
              <ReferenceLine segment={[{ x: 1, y: 1 }, { x: 100000, y: 100000 }]} stroke={p.axis} strokeWidth={1.5} />
              <Tooltip
                cursor={false}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox title="Test customer" rows={[{ label: 'Actual', value: gbp(payload[0].payload.rawA), color: p.series[0] }, { label: 'Predicted', value: gbp(payload[0].payload.rawP) }]} />
                  ) : null
                }
              />
              <Scatter data={avp} fill={p.series[0]} fillOpacity={0.55} stroke={p.surface} strokeWidth={1} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ---------- forecast ---------- */}
      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            Forecast · {dateLabel(st.forecast_from)} – {dateLabel(st.forecast_to)}
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            The best models, re-trained on the same winter season one year earlier ({num(st.season_train_customers)} customers), applied to every
            customer’s history at the end of the data.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat icon={PoundSterling} label="Forecast spend" value={gbpCompact(pr.forecast_total)} note="identified customers, next 3 months" />
          <Stat icon={CalendarClock} label="Same season last year" value={gbpCompact(st.season_last_year_actual)} note="actual, Dec 2010 – Mar 2011" />
          <Stat icon={Users} label="Expected buyers" value={num(pr.forecast_buyers)} note={`last year: ${num(st.season_last_year_buyers)} customers bought`} />
          <Stat label="Change vs last year" value={`${pr.forecast_total >= st.season_last_year_actual ? '+' : ''}${(((pr.forecast_total - st.season_last_year_actual) / st.season_last_year_actual) * 100).toFixed(0)}%`} note="the customer base grew in 2011" />
        </div>
        <ChartCard
          title="Forecast spend by segment"
          subtitle="Total predicted spend of each segment in the next 3 months"
          table={{ rows: forecastBySegment, columns: [{ key: 'segment', label: 'Segment' }, { key: 'spend', label: 'Forecast spend', align: 'right', render: (r) => gbp(r.spend) }, { key: 'prob', label: 'Avg buy probability', align: 'right', render: (r) => pct(r.prob, 0) }] }}
        >
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={forecastBySegment} layout="vertical" margin={{ top: 0, right: 72, left: 8, bottom: 0 }} barCategoryGap={8}>
              <CartesianGrid {...ax.gridV} />
              <XAxis type="number" {...ax.x} tickFormatter={gbpCompact} />
              <YAxis type="category" dataKey="segment" {...ax.y} width={140} tick={{ ...ax.y.tick, fill: p.ink }} />
              <Tooltip cursor={ax.cursor} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={payload[0].payload.segment} rows={[{ label: 'Forecast spend', value: gbp(payload[0].payload.spend), color: segmentColor(payload[0].payload.segment) }, { label: 'Avg buy probability', value: pct(payload[0].payload.prob, 0) }]} /> : null)} />
              <Bar dataKey="spend" radius={[0, 4, 4, 0]} maxBarSize={26} shape={(props) => <rect x={props.x} y={props.y} width={Math.max(props.width, 0)} height={props.height} rx={4} fill={segmentColor(props.payload.segment)} />}>
                <LabelList dataKey="spend" position="right" formatter={gbpCompact} style={{ fill: p.tick, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      <Insight action="Use the buy probability to prioritise marketing: contact high-probability customers with new-range offers, and send win-back offers to valuable customers whose probability has dropped. See every customer’s prediction in the Customer Explorer.">
        <p>
          Yes — the future is partly predictable from the past. The best classifier identifies next-quarter buyers with{' '}
          <span className="font-semibold">{pct(bestC.accuracy, 0)}</span> accuracy (vs {pct(baseC.accuracy, 0)} for always guessing “no”), and the
          spending model explains <span className="font-semibold">{pct(bestR.r2, 0)}</span> of the differences between customers, cutting the
          error of the simple baseline by {pct(1 - bestR.mae / baseR.mae, 0)}.
        </p>
        <p>
          The strongest signals are <span className="font-semibold">how much the customer spent in the last year</span> and in{' '}
          <span className="font-semibold">the same season last year</span> — loyal customers keep buying, and seasonal buyers come back at the same
          time of year. Individual predictions are still uncertain (one big wholesale order can change a lot), so they are best used to rank and
          group customers rather than as exact amounts.
        </p>
      </Insight>
    </div>
  )
}
