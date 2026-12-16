import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { substitutesFor } from '../data/substitutions.js'
import { nutritionForGrams, recipeNutrition, substituteRow } from '../lib/nutrition.js'
import { dietTags } from '../lib/diets.js'
import { seasonality } from '../lib/recipes.js'
import { currentMonth } from '../lib/season.js'
import { UNIT_SYSTEMS, displayAmount, toGrams } from '../lib/units.js'
import { DAY_NAMES, MEALS, formatWeek, shiftWeek, weekKeyFor } from '../lib/week.js'
import { newId } from '../lib/id.js'
import { useData } from '../state/DataContext.jsx'
import DietTags from '../components/DietTags.jsx'
import NutritionPanel from '../components/NutritionPanel.jsx'

const COMPARE = [['kcal', 'kcal', 0], ['protein', 'g protein', 1], ['fat', 'g fat', 1], ['carbs', 'g carbs', 1], ['fiber', 'g fiber', 1], ['sodium', 'mg sodium', 0]]

function round(v, d) {
  const f = 10 ** d
  return Math.round(v * f) / f
}

export default function Recipe() {
  const { id } = useParams()
  return <RecipeInner key={id || 'new'} />
}

function RecipeInner() {
  const { id } = useParams()
  const { recipeById, saved, toggleSaved, plans, setPlan, deleteRecipe, user, importedLoading, unitSystem, setUnitSystem } = useData()
  const navigate = useNavigate()
  const recipe = recipeById[id]
  const [servings, setServings] = useState(null)
  const [subs, setSubs] = useState({})
  const [openSub, setOpenSub] = useState(null)
  const [planOpen, setPlanOpen] = useState(false)
  const [planned, setPlanned] = useState(null)

  const result = useMemo(() => recipe && recipeNutrition(recipe, { servings: servings || recipe.servings, subs }), [recipe, servings, subs])
  if (!recipe && importedLoading) return <p className="muted">Loading recipe…</p>
  if (!recipe) return <p>Recipe not found. <Link to="/recipes">All recipes</Link></p>

  const n = servings || recipe.servings
  const tags = dietTags(result.rows, result.perServing, recipe.styles || [])
  const month = currentMonth()
  const season = seasonality(recipe, month)
  const isSaved = saved.includes(recipe.id)
  const isMine = recipe.source === 'user'

  const addToPlan = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    const week = f.get('week')
    const entry = { id: newId(), day: Number(f.get('day')), meal: f.get('meal'), recipeId: recipe.id, servings: n, subs }
    const plan = plans[week] || { entries: [] }
    setPlan(week, { ...plan, entries: [...(plan.entries || []), entry] })
    setPlanOpen(false)
    setPlanned({ week, day: entry.day, meal: entry.meal })
  }

  const thisWeek = weekKeyFor()
  const todayIndex = (new Date().getDay() + 6) % 7

  return (
    <div className="recipe-page">
      <Link to="/recipes" className="small">← Recipes</Link>
      <div className="section-head">
        <h1>{recipe.title}</h1>
        <div className="actions">
          <button type="button" className={`button ${isSaved ? 'secondary' : ''}`} onClick={() => toggleSaved(recipe.id)}>{isSaved ? '★ Saved' : '☆ Save'}</button>
          <button type="button" className="button" onClick={() => setPlanOpen((o) => !o)}>Add to meal plan</button>
          {isMine && <Link to={`/my-recipes/${recipe.id}/edit`} className="button secondary">Edit</Link>}
          {isMine && <button type="button" className="button danger" onClick={() => { deleteRecipe(recipe.id); navigate('/my-recipes') }}>Delete</button>}
        </div>
      </div>
      <p className="muted">{recipe.description}</p>
      {recipe.source === 'friend' && <p className="small">Shared by {recipe.ownerName || 'a friend'}</p>}
      <Citation recipe={recipe} />

      {planOpen && (
        <form className="card plan-form" onSubmit={addToPlan}>
          <label>Week
            <select name="week" defaultValue={thisWeek}>
              {[0, 1, 2, 3].map((w) => { const k = shiftWeek(thisWeek, w); return <option key={k} value={k}>{w === 0 ? 'This week' : w === 1 ? 'Next week' : formatWeek(k)}</option> })}
            </select>
          </label>
          <label>Day
            <select name="day" defaultValue={todayIndex}>{DAY_NAMES.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
          </label>
          <label>Meal
            <select name="meal" defaultValue={(recipe.meal || []).find((m) => MEALS.includes(m)) || 'dinner'}>{MEALS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
          </label>
          <span className="small muted">{n} servings{Object.keys(subs).length ? ', with your swaps' : ''}</span>
          <button className="button" type="submit">Add</button>
        </form>
      )}
      {planned && <p className="notice small">Added to {DAY_NAMES[planned.day]} {planned.meal}. <Link to={`/planner?week=${planned.week}`}>Open planner</Link></p>}

      <div className="meta">
        {recipe.minutes > 0 && <span>{recipe.minutes} min</span>}
        <span>{Math.round(season.score * 100)}% of fresh ingredients in season now</span>
      </div>
      <DietTags tags={tags} />
      {Object.keys(subs).length > 0 && <p className="tiny muted">Diet tags and nutrition reflect your substitutions.</p>}

      <div className="recipe-layout">
        <div>
          <section className="card">
            <div className="section-head">
              <h2>Ingredients</h2>
              <div className="amount-controls">
              <div className="stepper" aria-label="Servings">
                <button type="button" onClick={() => setServings(Math.max(1, n - 1))} aria-label="Fewer servings">−</button>
                <span>{n} serving{n === 1 ? '' : 's'}</span>
                <button type="button" onClick={() => setServings(n + 1)} aria-label="More servings">+</button>
              </div>
              <select className="unit-select" value={unitSystem} onChange={(e) => setUnitSystem(e.target.value)} aria-label="Units">
                {UNIT_SYSTEMS.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
              </select>
              </div>
            </div>
            <ul className="ingredient-list">
              {result.rows.map((row) => {
                const ing = INGREDIENT_BY_ID[row.ingredientId]
                const options = substitutesFor(row.originalId)
                const original = recipe.ingredients[row.index]
                return (
                  <li key={row.index} className={row.substituted ? 'subbed' : ''}>
                    <div className="ing-line">
                      <span><strong>{displayAmount(row.ingredientId, row.qty, row.unit, unitSystem)}</strong> <Link to={`/ingredient/${ing.id}`}>{ing.name.toLowerCase()}</Link>{row.prep ? <span className="muted">, {row.prep}</span> : null}
                        {ing.pnw && <span className="badge badge-pnw">PNW</span>}
                        {ing.months.includes(month) && !ing.staple && <span className="badge badge-season">in season</span>}
                        {row.substituted && <span className="badge">swap for {INGREDIENT_BY_ID[row.originalId].name.toLowerCase()}</span>}
                      </span>
                      {options.length > 0 && (
                        <button type="button" className="link-button small" onClick={() => setOpenSub(openSub === row.index ? null : row.index)}>
                          {openSub === row.index ? 'Close' : 'Substitute'}
                        </button>
                      )}
                    </div>
                    {openSub === row.index && (
                      <SubTable
                        original={{ ...original, qty: (original.qty * n) / recipe.servings }}
                        options={options}
                        servings={n}
                        current={subs[row.index] || null}
                        system={unitSystem}
                        onPick={(subId) => setSubs((s) => { const next = { ...s }; if (subId) next[row.index] = subId; else delete next[row.index]; return next })}
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
          <section className="card">
            <h2>Method</h2>
            {recipe.steps.length > 0
              ? <ol className="steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              : recipe.citation?.url && (
                <p>
                  {recipe.chef ? `${recipe.chef}'s` : 'The'} full method is on{' '}
                  <a href={recipe.citation.url} target="_blank" rel="noopener noreferrer">{recipe.citation.name || 'the source site'}</a>.
                </p>
              )}
          </section>
        </div>
        <NutritionPanel nutrition={result.perServing} title="Nutrition per serving" />
      </div>
      {!user && isMine && <p className="tiny muted">This recipe is stored on this device. Sign in to sync it and share with friends.</p>}
    </div>
  )
}

function SubTable({ original, options, servings, current, onPick, system }) {
  const rows = [
    { id: null, label: `${INGREDIENT_BY_ID[original.ingredientId].name} (original)`, row: original },
    ...options.map((o) => ({ id: o.id, label: INGREDIENT_BY_ID[o.id].name, note: o.note, row: substituteRow(original, o, original.qty) })),
  ]
  return (
    <div className="sub-table">
      <table>
        <thead>
          <tr><th>Option</th><th>Amount</th>{COMPARE.map(([, label]) => <th key={label}>{label}<span className="tiny"> /serving</span></th>)}<th /></tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const nut = nutritionForGrams(r.row.ingredientId, r.id ? r.row.grams : toGrams(r.row.ingredientId, r.row.qty, r.row.unit))
            const chosen = current === r.id
            return (
              <tr key={r.id || 'orig'} className={chosen ? 'chosen' : ''}>
                <td>{r.label}{r.note && <div className="tiny muted">{r.note}</div>}</td>
                <td>{displayAmount(r.row.ingredientId, r.row.qty, r.row.unit, system)}</td>
                {COMPARE.map(([k, label, d]) => <td key={label}>{round(nut[k] / servings, d)}</td>)}
                <td>{chosen ? <span className="small">✓</span> : <button type="button" className="link-button small" onClick={() => onPick(r.id)}>Use</button>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Citation({ recipe }) {
  const c = recipe.citation
  const b = recipe.book
  if (b?.title) {
    return (
      <div className="small citation book-citation">
        {b.cover && <img src={b.cover} alt="" className="book-cover small-cover" onError={(e) => { e.currentTarget.hidden = true }} />}
        <span>
          From the cookbook{' '}
          {b.url ? <a href={b.url} target="_blank" rel="noopener noreferrer"><strong>{b.title}</strong></a> : <strong>{b.title}</strong>}
          {b.authors?.length > 0 && <> by {b.authors.join(' and ')}</>}
          {b.year && <> ({b.year})</>}
          {b.page && <>, page {b.page}</>}.
          {b.isbn && <span className="tiny muted"> ISBN {b.isbn}</span>}
        </span>
      </div>
    )
  }
  if (recipe.chef && c?.url) {
    return (
      <p className="small citation">
        Recipe by <strong>{recipe.chef}</strong>, published by{' '}
        <a href={c.url} target="_blank" rel="noopener noreferrer">{c.name || c.url}</a>.
        Ingredients are listed as published; nutrition is estimated from the closest catalog matches.
      </p>
    )
  }
  if (recipe.imported && c?.url) {
    return (
      <p className="small citation">
        Recipe from{' '}
        <a href={c.url} target="_blank" rel="noopener noreferrer">{c.name || c.url}</a>
        {recipe.rating && <>, rated {recipe.rating.value.toFixed(1)} from {recipe.rating.count.toLocaleString()} ratings</>}.
        {recipe.steps.length ? ' Ingredients and steps are as published' : ' Ingredients are as published, and the method is on the source page'}; nutrition is estimated from the closest catalog matches.
      </p>
    )
  }
  if (c?.name || c?.url) {
    const label = c.name || c.url
    return (
      <p className="small citation">
        Adapted from{' '}
        {/^https?:\/\//.test(c.url || '') ? <a href={c.url} target="_blank" rel="noopener noreferrer">{label}</a> : label}
      </p>
    )
  }
  if (recipe.source === 'seed') return <p className="tiny muted citation">FreshForager house recipe</p>
  return null
}
