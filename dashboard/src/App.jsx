import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Database, TrendingUp, Package, Users, PieChart, BrainCircuit, Search, Info, Moon, Sun, Menu, X, ShoppingBag,
} from 'lucide-react'
import { useTheme } from './lib/theme'
import Overview from './pages/Overview'
import Dataset from './pages/Dataset'
import Trends from './pages/Trends'
import Products from './pages/Products'
import Customers from './pages/Customers'
import Segments from './pages/Segments'
import Prediction from './pages/Prediction'
import Explorer from './pages/Explorer'
import About from './pages/About'

export const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, element: <Overview />, group: 'Project' },
  { to: '/dataset', label: 'Dataset & Cleaning', icon: Database, element: <Dataset />, group: 'Project' },
  { to: '/trends', label: 'Sales Trends', icon: TrendingUp, element: <Trends />, group: 'Analysis' },
  { to: '/products', label: 'Products & Markets', icon: Package, element: <Products />, group: 'Analysis' },
  { to: '/customers', label: 'Customer Analysis', icon: Users, element: <Customers />, group: 'Analysis' },
  { to: '/segments', label: 'Customer Segments', icon: PieChart, element: <Segments />, group: 'Machine Learning' },
  { to: '/prediction', label: 'Spending Prediction', icon: BrainCircuit, element: <Prediction />, group: 'Machine Learning' },
  { to: '/explorer', label: 'Customer Explorer', icon: Search, element: <Explorer />, group: 'Machine Learning' },
  { to: '/about', label: 'About & Methodology', icon: Info, element: <About />, group: 'Project info' },
]

function Sidebar({ onNavigate }) {
  const groups = [...new Set(NAV.map((n) => n.group))]
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white">
          <ShoppingBag size={18} />
        </div>
        <div className="leading-tight">
          <div className="text-[14px] font-semibold text-ink">Customer Analysis</div>
          <div className="text-xs text-ink-2">Online Retail II · 2009–2011</div>
        </div>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g}>
            <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">{g}</div>
            {NAV.filter((n) => n.group === g).map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] transition-colors ${
                    isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                  }`
                }
              >
                <Icon size={17} />
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-5 py-4 text-xs leading-relaxed text-ink-2">
        <div className="font-semibold text-ink">Intro to Data Science Lab</div>
        BS (IT) · Fall 2026
        <div className="mt-1">Uruba Malik · Ahmed Javerri · Qurat Un Nisa</div>
      </div>
    </div>
  )
}

export default function App() {
  const { mode, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const current = NAV.find((n) => n.to === pathname) || NAV[0]

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${current.label} · E-Commerce Customer Analysis`
  }, [pathname, current.label])

  return (
    <div className="min-h-screen lg:pl-[260px]">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-line bg-surface lg:block">
        <Sidebar />
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[270px] bg-surface shadow-xl">
            <button className="absolute top-5 right-4 text-ink-2" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-plane/85 px-4 backdrop-blur md:px-8">
        <div className="flex items-center gap-3">
          <button className="text-ink-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-ink-2 sm:inline">E-Commerce Customer Analysis System</span>
            <span className="hidden text-ink-3 sm:inline">/</span>
            <span className="font-medium text-ink">{current.label}</span>
          </div>
        </div>
        <button
          onClick={toggle}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
          aria-label="Toggle dark mode"
        >
          {mode === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          {mode === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>

      <main key={pathname} className="page-enter mx-auto max-w-[1320px] min-w-0 overflow-x-clip px-4 py-8 md:px-8 md:py-10">
        <Routes>
          {NAV.map((n) => (
            <Route key={n.to} path={n.to} element={n.element} />
          ))}
          <Route path="*" element={<Overview />} />
        </Routes>
      </main>
    </div>
  )
}
