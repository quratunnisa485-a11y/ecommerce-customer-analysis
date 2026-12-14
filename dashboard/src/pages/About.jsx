import { Link } from 'react-router-dom'
import { CheckCircle2, ArrowRight, User, AlertCircle, Terminal } from 'lucide-react'
import { PageHeader, Card } from '../components/ui'

const OBJECTIVES = [
  { text: 'Analyse customer purchasing and spending behaviour', where: 'Customer Analysis', to: '/customers' },
  { text: 'Identify sales and product trends', where: 'Sales Trends · Products & Markets', to: '/trends' },
  { text: 'Explore different customer segments', where: 'Customer Segments', to: '/segments' },
  { text: 'Investigate the possibility of predicting future customer spending', where: 'Spending Prediction', to: '/prediction' },
  { text: 'Present findings through meaningful visualizations', where: 'This dashboard + the notebook', to: '/' },
]

const CONCEPTS = [
  ['Data collection & loading', 'Two Excel sheets combined with pandas; cached as Parquet for speed'],
  ['Data cleaning & preprocessing', 'Duplicates, cancellations, non-product codes, invalid values, reversed orders'],
  ['Exploratory Data Analysis', 'Trends over time, seasonality, weekday × hour, products, countries'],
  ['Descriptive statistics', 'Means, medians, percentiles, distributions, correlation, Pareto analysis'],
  ['Feature engineering & encoding', 'RFM, rolling-window spend, same-season spend, one-hot encoded country'],
  ['Scaling', 'Log transform + StandardScaler before K-Means and linear models'],
  ['Unsupervised learning', 'K-Means clustering, elbow method, silhouette score'],
  ['Supervised learning', 'Logistic / Linear Regression, Random Forest, Gradient Boosting'],
  ['Train–test split & evaluation', '80/20 split; accuracy, precision, recall, F1, ROC AUC, MAE, RMSE, R²'],
  ['Data visualization', 'Matplotlib & Seaborn in the notebook; React + Recharts in this dashboard'],
]

const TEAM = [
  { name: 'Uruba Malik', reg: '79774' },
  { name: 'Ahmed Javerri', reg: '84113' },
  { name: 'Qurat Un Nisa', reg: '84403' },
]

const LIMITS = [
  'Data comes from one UK online retailer between Dec 2009 and Dec 2011, so results may not apply to other shops or later years.',
  'About 23% of rows have no Customer ID; they count in sales trends but not in customer analysis.',
  'Many customers are wholesalers, so a single large order can strongly change one customer’s totals.',
  'The Dec 2011 – Mar 2012 forecast cannot be checked: the dataset ends on 9 Dec 2011.',
  'The project is an educational prototype: it does not connect to a live store, payments or inventory.',
]

export default function About() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Project information" title="About & Methodology">
        E-Commerce Customer Analysis System — Introduction to Data Science lab project, BS (IT), Fall 2026. Lab Engineer: Engr. Jawad Ahmed.
      </PageHeader>

      <Card title="Proposal objectives — all delivered">
        <ul className="divide-y divide-line">
          {OBJECTIVES.map((o) => (
            <li key={o.text} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-3 text-[14px] text-ink">
                <CheckCircle2 size={18} className="shrink-0 text-good" />
                {o.text}
              </span>
              <Link to={o.to} className="inline-flex items-center gap-1 pl-7 text-[13px] font-medium text-accent hover:underline sm:pl-0">
                {o.where} <ArrowRight size={13} />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Course concepts used">
          <dl className="space-y-3">
            {CONCEPTS.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(0,190px)_1fr] gap-4 text-[13.5px]">
                <dt className="font-medium text-ink">{k}</dt>
                <dd className="text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <div className="space-y-6">
          <Card title="Team">
            <div className="grid gap-3 sm:grid-cols-3">
              {TEAM.map((t) => (
                <div key={t.reg} className="rounded-lg bg-surface-2 p-4 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <User size={20} />
                  </div>
                  <div className="mt-2 text-[14px] font-semibold text-ink">{t.name}</div>
                  <div className="tabular text-xs text-ink-2">Reg. {t.reg}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Technology">
            <div className="grid gap-4 text-[13.5px] sm:grid-cols-2">
              <div>
                <div className="mb-1.5 font-semibold text-ink">Analysis (Python)</div>
                <p className="leading-relaxed text-ink-2">Jupyter Notebook, pandas, NumPy, scikit-learn, Matplotlib, Seaborn</p>
              </div>
              <div>
                <div className="mb-1.5 font-semibold text-ink">Dashboard (web)</div>
                <p className="leading-relaxed text-ink-2">React, Vite, Tailwind CSS, Recharts, React Router — no backend needed</p>
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-surface-2 p-4 text-[13px] leading-relaxed text-ink-2">
              <span className="font-semibold text-ink">How they connect: </span>
              the notebook does all cleaning, analysis and machine learning, then exports the results as JSON files. The dashboard simply reads those
              files and draws them.
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Limitations">
          <ul className="space-y-3">
            {LIMITS.map((l) => (
              <li key={l} className="flex gap-3 text-[13.5px] leading-relaxed text-ink-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-ink-3" />
                {l}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="How to run the project">
          <ol className="space-y-4 text-[13.5px]">
            <li>
              <div className="font-medium text-ink">1. Run the analysis notebook</div>
              <pre className="mt-1.5 overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs text-ink">
                pip install -r requirements.txt{'\n'}jupyter notebook notebooks/E-Commerce_Customer_Analysis.ipynb
              </pre>
            </li>
            <li>
              <div className="font-medium text-ink">2. Start the dashboard</div>
              <pre className="mt-1.5 overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs text-ink">
                cd dashboard{'\n'}npm install{'\n'}npm run dev
              </pre>
            </li>
            <li className="flex gap-2 text-ink-2">
              <Terminal size={15} className="mt-0.5 shrink-0" />
              Running the notebook again regenerates every number and chart on this site.
            </li>
          </ol>
        </Card>
      </div>

      <p className="text-center text-xs text-ink-3">
        Dataset: Online Retail II, UCI Machine Learning Repository — archive.ics.uci.edu/dataset/502/online+retail+ii
      </p>
    </div>
  )
}
