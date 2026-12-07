import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { INGREDIENTS, INGREDIENT_BY_ID, CATEGORIES } from '../data/ingredients.js'
import { MONTHS, currentMonth } from '../lib/season.js'
import { suggestPairings, suggestRecipes } from '../lib/suggest.js'
import { analyze } from '../lib/recipes.js'
import { matchesDiets } from '../lib/diets.js'
import { useSessionState } from '../lib/useSessionState.js'
import { useData } from '../state/DataContext.jsx'
import MonthPicker from '../components/MonthPicker.jsx'
import DietFilter, { useDietFilter } from '../components/DietFilter.jsx'
import RecipeCard from '../components/RecipeCard.jsx'

const MODES = [
  { id: 'all', label: 'Everything in season' },
  { id: 'grown', label: 'Farm & market' },
  { id: 'forage', label: 'Forage & harvest' },
]

export default function Explore() {
  const { allRecipes } = useData()
  const [month, setMonth] = useSessionState('ff:month', currentMonth())
  const [mode, setMode] = useSessionState('ff:mode', 'all')
  const [region, setRegion] = useSessionState('ff:region', 'all')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [showStaples, setShowStaples] = useState(false)
  const [selected, setSelected] = useSessionState('ff:selected', [])
  const [extras, setExtras] = useSessionState('ff:extras', [])
  const dietFilter = useDietFilter()

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return INGREDIENTS.filter((i) => {
      if (q) return i.name.toLowerCase().includes(q)
      if (region === 'pnw' && !i.pnw) return false
      if (i.staple) return showStaples && mode !== 'forage'
      if (!i.months.includes(month)) return false
      if (mode === 'forage' && !i.forage) return false
      if (mode === 'grown' && i.forage) return false
      if (category && i.cat !== category) return false
      return true
    })
  }, [month, mode, region, category, search, showStaples])

  const grouped = useMemo(() => {
    const g = {}
    for (const i of visible) (g[i.cat] ||= []).push(i)
    return Object.entries(CATEGORIES).filter(([c]) => g[c]).map(([c, label]) => ({ cat: c, label, items: g[c] }))
  }, [visible])

  const toggleSelected = (id) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id))
    } else {
      setSelected([...selected, id])
      setExtras(extras.filter((x) => x !== id))
    }
  }
  const toggleExtra = (id) => setExtras(extras.includes(id) ? extras.filter((x) => x !== id) : [...extras, id])

  const pairings = useMemo(() => suggestPairings(selected, month), [selected, month])
  const recipes = useMemo(() => {
    if (!selected.length) return []
    // Imported site recipes stay in the Recipes tab.
    return suggestRecipes(allRecipes.filter((r) => !r.imported), { selected, extras, month })
      .filter((r) => matchesDiets(analyze(r.recipe).tags, dietFilter.required))
      .slice(0, 12)
  }, [allRecipes, selected, extras, month, dietFilter.required])

  const categoriesInView = useMemo(() => {
    const cats = new Set(INGREDIENTS.filter((i) => !i.staple && i.months.includes(month) && (region !== 'pnw' || i.pnw) && (mode !== 'forage' || i.forage) && (mode !== 'grown' || !i.forage)).map((i) => i.cat))
    return Object.entries(CATEGORIES).filter(([c]) => cats.has(c))
  }, [month, mode, region])

  return (
    <div className="explore">
      <section className="hero">
        <div>
          <h1>What's fresh in {MONTHS[month - 1]}</h1>
          <p className="muted">
            {region === 'pnw' ? 'Pacific Northwest produce, seafood and wild foods in season.' : 'Seasonal produce and seafood, with Pacific Northwest specialties tagged.'}{' '}
            Pick a few ingredients to see what goes with them and what to cook.
          </p>
        </div>
        <MonthPicker month={month} onChange={setMonth} />
      </section>

      <div className="toolbar">
        <div className="segmented" role="tablist">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'on' : ''} onClick={() => { setMode(m.id); setCategory('') }}>{m.label}</button>
          ))}
        </div>
        <select value={region} onChange={(e) => { setRegion(e.target.value); setCategory('') }} aria-label="Region">
          <option value="all">All ingredients</option>
          <option value="pnw">Pacific Northwest only</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categoriesInView.map(([c, label]) => <option key={c} value={c}>{label}</option>)}
        </select>
        <input type="search" placeholder="Search any ingredient" value={search} onChange={(e) => setSearch(e.target.value)} />
        {mode !== 'forage' && (
          <label className="check small"><input type="checkbox" checked={showStaples} onChange={(e) => setShowStaples(e.target.checked)} /> Pantry staples</label>
        )}
      </div>

      <p className="tiny muted legend"><span className="forage-dot" /> foraged or wild-harvested (all PNW) · <span className="pnw-tag">PNW</span> Pacific Northwest specialty</p>

      {mode === 'forage' && (
        <p className="notice small">Only eat wild foods you have positively identified. Check WDFW / ODFW shellfish biotoxin closures before harvesting, and follow land-manager rules and permits.</p>
      )}

      <div className="explore-grid">
        <div className="ingredient-groups">
          {grouped.length === 0 && <p className="muted">Nothing matches. Try another month or filter.</p>}
          {grouped.map((g) => (
            <section key={g.cat}>
              <h3 className="group-title">{g.label}</h3>
              <div className="ing-chips">
                {g.items.map((i) => (
                  <span key={i.id} className={`ing-chip ${selected.includes(i.id) ? 'on' : ''}`}>
                    <button type="button" onClick={() => toggleSelected(i.id)} aria-pressed={selected.includes(i.id)}>
                      {i.forage && <span className="forage-dot" title="Foraged / wild harvested" />}
                      {i.name}
                      {i.pnw && !i.forage && region !== 'pnw' && <span className="pnw-tag" title="Pacific Northwest specialty">PNW</span>}
                      {!i.months.includes(month) && !i.staple && <span className="tiny muted"> (out of season)</span>}
                    </button>
                    <Link to={`/ingredient/${i.id}`} className="ing-info" aria-label={`About ${i.name}`}>i</Link>
                  </span>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="selection-panel card">
          <h2>Your basket</h2>
          {selected.length === 0 && <p className="muted small">Tap ingredients to add them. Pairings and recipe ideas appear here.</p>}
          {selected.length > 0 && (
            <>
              <div className="ing-chips">
                {selected.map((id) => (
                  <button key={id} type="button" className="chip chip-on" onClick={() => toggleSelected(id)}>{INGREDIENT_BY_ID[id]?.name} ×</button>
                ))}
                {extras.map((id) => (
                  <button key={id} type="button" className="chip chip-extra" onClick={() => toggleExtra(id)}>{INGREDIENT_BY_ID[id]?.name} ×</button>
                ))}
              </div>
              <button type="button" className="link-button small" onClick={() => { setSelected([]); setExtras([]) }}>Clear</button>
              <h3>Pairs well with</h3>
              <ul className="pairings">
                {pairings.map((p) => (
                  <li key={p.id}>
                    <button type="button" className={`pair ${extras.includes(p.id) ? 'on' : ''}`} onClick={() => toggleExtra(p.id)} aria-pressed={extras.includes(p.id)}>
                      <span className="pair-name">
                        {p.ingredient.forage && <span className="forage-dot" />}
                        {p.ingredient.name}
                        {p.ingredient.pnw && <span className="badge badge-pnw">PNW</span>}
                        {p.inSeason && !p.ingredient.staple && <span className="badge badge-season">in season</span>}
                      </span>
                      <span className="tiny muted">with {p.with.map((id) => INGREDIENT_BY_ID[id].name.toLowerCase()).join(', ')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>

      {selected.length > 0 && (
        <section className="suggested">
          <div className="section-head">
            <h2>Recipe ideas</h2>
            <Link to="/recipes" className="small">Browse all recipes →</Link>
          </div>
          <DietFilter filter={dietFilter} />
          {recipes.length === 0 && <p className="muted">No recipes match this basket and diet filter yet. Try removing a diet, or <Link to="/my-recipes/new">add your own recipe</Link>.</p>}
          <div className="recipe-grid">
            {recipes.map((r) => (
              <RecipeCard key={r.recipe.id} recipe={r.recipe} month={month} required={dietFilter.required} matched={r.matchedSelected} extras={r.matchedExtras} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
