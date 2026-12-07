import { useMemo, useState } from 'react'
import { CHEFS, CHEF_RECIPES } from '../data/chefRecipes.js'

const COUNTS = CHEF_RECIPES.reduce((acc, r) => ({ ...acc, [r.chef]: (acc[r.chef] || 0) + 1 }), {})
const CHEF_NAMES = Object.keys(COUNTS).sort((a, b) => COUNTS[b] - COUNTS[a] || a.localeCompare(b))

export default function ChefRecipes() {
  const [chef, setChef] = useState('')
  const [q, setQ] = useState('')

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return CHEF_RECIPES.filter((r) => (!chef || r.chef === chef) && (!term || `${r.title} ${r.chef}`.toLowerCase().includes(term)))
  }, [chef, q])

  const info = chef && CHEFS[chef]

  return (
    <div>
      <h1>Chef recipes</h1>
      <p className="muted">
        Recipes published by Michelin-starred chefs. Each one opens on the site that published it, which is credited as the source.
      </p>
      <div className="toolbar">
        <input type="search" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={chef} onChange={(e) => setChef(e.target.value)} aria-label="Chef">
          <option value="">All chefs ({CHEF_RECIPES.length})</option>
          {CHEF_NAMES.map((c) => <option key={c} value={c}>{c} ({COUNTS[c]})</option>)}
        </select>
      </div>
      <div className="chip-row">
        <span className="chip-label">Chef</span>
        <button type="button" className={`chip ${chef ? '' : 'chip-on'}`} onClick={() => setChef('')}>All</button>
        {CHEF_NAMES.map((c) => (
          <button type="button" key={c} className={`chip ${chef === c ? 'chip-on' : ''}`} onClick={() => setChef(chef === c ? '' : c)}>{c}</button>
        ))}
      </div>
      {info && <p className="small"><strong>{chef}</strong>: {info.restaurant}. {info.stars}.</p>}
      <p className="muted small">{list.length} recipe{list.length === 1 ? '' : 's'}</p>
      <ul className="chef-recipes">
        {list.map((r) => (
          <li key={r.url} className="card">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="chef-recipe-title">{r.title}</a>
            <div className="small muted">
              <button type="button" className="link-button" onClick={() => setChef(r.chef)}>{r.chef}</button>
              {' · '}Source: <a href={r.url} target="_blank" rel="noopener noreferrer">{r.source}</a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
