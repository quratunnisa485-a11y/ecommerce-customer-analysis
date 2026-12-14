import { useEffect, useState } from 'react'

// The dashboard has no backend: the Jupyter notebook exports JSON files into public/data/,
// and every page loads the files it needs from there. Files are cached after the first load.
const cache = {}
const pending = {}

function load(name) {
  if (!pending[name]) {
    pending[name] = fetch(`${import.meta.env.BASE_URL}data/${name}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load ${name}.json (${r.status})`)
        return r.json()
      })
      .then((json) => (cache[name] = json))
  }
  return pending[name]
}

/** useData('overview', 'trends') → [overview, trends] (undefined while loading) */
export function useData(...names) {
  const key = names.join('|')
  const [state, setState] = useState(() => names.map((n) => cache[n]))
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    Promise.all(names.map(load))
      .then((values) => alive && setState(values))
      .catch((e) => alive && setError(e.message))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return { data: state, ready: state.every(Boolean), error }
}
