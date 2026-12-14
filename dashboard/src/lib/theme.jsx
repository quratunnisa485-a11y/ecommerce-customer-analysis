import { createContext, useContext, useEffect, useState } from 'react'

// Colour palette (validated for colour-blind safety). Light and dark steps of the same hues.
const PALETTES = {
  light: {
    series: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
    neutral: '#9c9c9c',
    grid: '#e7e7e7',
    axis: '#c2c2c2',
    tick: '#666666',
    ink: '#191919',
    surface: '#ffffff',
    cursor: 'rgba(11,11,11,0.05)',
    // sequential blue ramp (100 → 700) for heatmaps
    ramp: ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'],
    diverging: { neg: '#ec4647', mid: '#efefef', pos: '#257de0' },
  },
  dark: {
    series: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
    neutral: '#6f6f6f',
    grid: '#303030',
    axis: '#474747',
    tick: '#9c9c9c',
    ink: '#efefef',
    surface: '#191919',
    cursor: 'rgba(255,255,255,0.06)',
    ramp: ['#1a2533', '#172d47', '#15355c', '#0e3d7e', '#0f4a96', '#1757ac', '#1b64be', '#2370cd', '#257de0', '#338ced', '#519ced', '#6aabf1', '#84b9f3'],
    diverging: { neg: '#eb6263', mid: '#383838', pos: '#338ced' },
  },
}

// Each customer segment always keeps the same colour, on every page.
export const SEGMENTS = ['Champions', 'Recent Customers', 'At Risk', 'Lost / Hibernating']
const SEGMENT_SLOT = { Champions: 0, 'Recent Customers': 2, 'At Risk': 1 }

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => document.documentElement.dataset.theme || 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = mode
    localStorage.setItem('theme', mode)
  }, [mode])
  const p = PALETTES[mode]
  const segmentColor = (name) => (name in SEGMENT_SLOT ? p.series[SEGMENT_SLOT[name]] : p.neutral)
  return (
    <ThemeContext.Provider value={{ mode, toggle: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')), p, segmentColor }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)

/** Pick a colour from the sequential ramp for a value between 0 and 1. */
export function rampColor(ramp, t) {
  const i = Math.max(0, Math.min(ramp.length - 1, Math.round(t * (ramp.length - 1))))
  return ramp[i]
}

/** Blend two hex colours (t = 0 → a, t = 1 → b). Used for the diverging correlation scale. */
export function mix(a, b, t) {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16))
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
