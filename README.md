# E-Commerce Customer Analysis System

Introduction to Data Science Lab — BS (IT), Fall 2026
Team: Uruba Malik (79774) · Ahmed Javerri (84113) · Qurat Un Nisa (84403)
Lab Engineer: Engr. Jawad Ahmed

We analyse ~1.07 million transactions of a UK online gift retailer (UCI **Online Retail II**, Dec 2009 – Dec 2011) to understand customer buying behaviour, group customers into segments with K-Means, and predict what each customer will spend in the next 3 months. The results are presented in an interactive web dashboard.

## Project structure

```
IdsLabProject/
├── online_retail_II.xlsx                    raw dataset (2 sheets)
├── notebooks/
│   └── E-Commerce_Customer_Analysis.ipynb   ALL analysis + machine learning (the report)
├── data/                                    cache created by the notebook (Parquet, auto-generated)
├── dashboard/                               React website (frontend, no backend)
│   ├── public/data/*.json                   results exported by the notebook
│   └── src/
│       ├── pages/                           one file per dashboard page
│       ├── components/                      shared cards, tables, heatmap, tooltips
│       └── lib/                             data loading, number formatting, colours/theme
├── requirements.txt                         Python libraries
└── README.md
```

## How it works

```
online_retail_II.xlsx ──► Jupyter notebook ──► dashboard/public/data/*.json ──► React dashboard
                          (clean, analyse,        (small result files)           (reads JSON,
                           cluster, predict)                                      draws charts)
```

The notebook does every calculation. The dashboard only displays the results, so it needs no server or database.

## How to run

**1. Analysis notebook** (Python 3.10+)

```bash
pip install -r requirements.txt
jupyter notebook notebooks/E-Commerce_Customer_Analysis.ipynb
```

Run all cells. The first run reads the Excel file (≈2–3 minutes) and saves a faster Parquet copy in `data/`; later runs take about a minute. The last section writes the JSON files the dashboard uses.

**2. Dashboard** (Node.js 18+)

```bash
cd dashboard
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173). To make a static build for hosting (Netlify, GitHub Pages, …): `npm run build` → upload the `dashboard/dist` folder.

## Notebook sections

| # | Section | Main methods |
|---|---|---|
| 1 | Data understanding | load 2 sheets, types, missing values, unique counts |
| 2 | Data preparation | remove duplicates (sheets overlap 1–9 Dec 2010), cancellations, non-product codes, invalid values, purchases reversed by a cancellation |
| 3 | EDA | monthly trends, seasonality, weekday × hour, products, countries, order size, cancellations |
| 4 | Customer analysis | RFM (Recency, Frequency, Monetary), Pareto curve, correlation |
| 5 | Segmentation | log + StandardScaler, K-Means (k = 2…10), elbow + silhouette, k = 4 |
| 6 | Prediction | time-based features, 80/20 split; Logistic Regression / Random Forest / Gradient Boosting (will they buy?) and Linear Regression / Random Forest / Gradient Boosting (how much?) |
| 7 | Export | JSON files for the dashboard |

## Dashboard pages

Overview · Dataset & Cleaning · Sales Trends · Products & Markets · Customer Analysis · Customer Segments · Spending Prediction · Customer Explorer (look up any customer) · About & Methodology. The dashboard has a light and a dark theme, and most charts have a **Table** button that shows the exact numbers.

## Key results

- Revenue after cleaning: **£19.0M** from 39,251 orders and 5,839 identified customers
- Strong seasonality: sales peak every **November**
- Top 20% of customers bring **77%** of revenue; 28% of customers bought only once
- 4 segments: Champions (20% of customers, 73% of revenue), Recent Customers, At Risk, Lost / Hibernating
- "Will they buy in the next 3 months?" — **75% accuracy, ROC AUC 0.81** (baseline 56%)
- "How much will they spend?" — Gradient Boosting, **R² 0.52**, MAE £320 (baseline MAE £360)

## Limitations

One UK retailer, 2009–2011 only. About 23% of rows have no Customer ID, so they are excluded from customer-level analysis. Many customers are wholesalers, so a single big order can change one customer's numbers a lot. The Dec 2011 – Mar 2012 forecast cannot be checked, because the data ends on 9 Dec 2011.
