import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DAY_NAMES, MEALS, dayDate, formatWeek, shiftWeek, weekKeyFor } from '../lib/week.js'
import { weekNutrition, entryNutrition } from '../lib/plan.js'
import { analyze } from '../lib/recipes.js'
import { matchesDiets } from '../lib/diets.js'
import { NUTRIENTS } from '../data/nutrients.js'
import { newId } from '../lib/id.js'
import { useData } from '../state/DataContext.jsx'
import NutritionPanel, { MacroSplit } from '../components/NutritionPanel.jsx'
import { useDietFilter } from '../components/DietFilter.jsx'

export default function Planner() {
  const { plans, setPlan, recipeById, allRecipes, saved } = useData()
  const [params, setParams] = useSearchParams()
  const week = params.get('week') || weekKeyFor()
  const setWeek = (w) => setParams({ week: w })
  const plan = useMemo(() => plans[week] || { entries: [] }, [plans, week])
  const entries = useMemo(() => plan.entries || [], [plan])
  const [adding, setAdding] = useState(null) // { day, meal }
  const [view, setView] = useState('average')

  const save = (next) => setPlan(week, { ...plan, entries: next })
  const updateEntry = (id, patch) => save(entries.map((e) => (e.id === id ? { ...e, ...patch } : e)))
  const removeEntry = (id) => save(entries.filter((e) => e.id !== id))

  const nutrition = useMemo(() => weekNutrition(entries, recipeById), [entries, recipeById])
  const daysForAvg = Math.max(1, nutrition.plannedDays)
  const average = Object.fromEntries(Object.entries(nutrition.total).map(([k, v]) => [k, v / daysForAvg]))
  const maxKcal = Math.max(2000, ...nutrition.days.map((d) => d.kcal))

  return (
    <div className="planner">
      <div className="section-head">
        <h1>Meal plan</h1>
        <div className="week-nav">
          <button type="button" className="icon-button" onClick={() => setWeek(shiftWeek(week, -1))} aria-label="Previous week">‹</button>
          <span>{formatWeek(week)}</span>
          <button type="button" className="icon-button" onClick={() => setWeek(shiftWeek(week, 1))} aria-label="Next week">›</button>
          {week !== weekKeyFor() && <button type="button" className="link-button small" onClick={() => setWeek(weekKeyFor())}>This week</button>}
        </div>
        <div className="actions">
          <Link to={`/grocery?week=${week}`} className="button">Grocery list</Link>
          {entries.length > 0 && <button type="button" className="button secondary" onClick={() => save([])}>Clear week</button>}
        </div>
      </div>

      <div className="week-grid">
        {DAY_NAMES.map((d, day) => (
          <div key={d} className="day-col card">
            <div className="day-head">
              <strong>{d.slice(0, 3)}</strong> <span className="muted small">{dayDate(week, day).getDate()}</span>
              <span className="tiny muted day-kcal">{Math.round(nutrition.days[day].kcal)} kcal</span>
            </div>
            {MEALS.map((meal) => {
              const here = entries.filter((e) => e.day === day && e.meal === meal)
              return (
                <div key={meal} className="meal-slot">
                  <div className="meal-label tiny">{meal}</div>
                  {here.map((e) => {
                    const r = recipeById[e.recipeId]
                    if (!r) return <div key={e.id} className="entry missing">Recipe unavailable <button type="button" className="icon-button" onClick={() => removeEntry(e.id)}>×</button></div>
                    const per = entryNutrition(e, r).perServing
                    return (
                      <div key={e.id} className="entry">
                        <Link to={`/recipe/${r.id}`} className="small">{r.title}</Link>
                        <div className="entry-meta tiny">
                          <label title="Servings to cook (for the grocery list)">
                            cook <input type="number" min="1" value={e.servings} onChange={(ev) => updateEntry(e.id, { servings: Math.max(1, Number(ev.target.value) || 1) })} />
                          </label>
                          <span>{Math.round(per.kcal)} kcal/serv</span>
                          {(Object.keys(e.subs || {}).length > 0 || Object.keys(e.parts || {}).length > 0) && <span title="Has your changes">⇄</span>}
                          <button type="button" className="icon-button" onClick={() => removeEntry(e.id)} aria-label="Remove">×</button>
                        </div>
                      </div>
                    )
                  })}
                  <button type="button" className="add-slot" onClick={() => setAdding({ day, meal })} aria-label={`Add ${meal} on ${d}`}>+</button>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {adding && (
        <RecipePicker
          title={`${DAY_NAMES[adding.day]} ${adding.meal}`}
          recipes={allRecipes}
          saved={saved}
          meal={adding.meal}
          onClose={() => setAdding(null)}
          onPick={(r) => { save([...entries, { id: newId(), day: adding.day, meal: adding.meal, recipeId: r.id, servings: r.servings, subs: {} }]); setAdding(null) }}
        />
      )}

      <section className="week-summary">
        <h2>Weekly nutrition</h2>
        {entries.length === 0 ? <p className="muted">Add meals to see your week's calories, macros and micronutrients.</p> : (
          <>
            <p className="small muted">Per person, counting one serving of each planned meal. {nutrition.plannedDays} of 7 days planned.</p>
            <div className="kcal-chart" aria-label="Calories per day">
              {nutrition.days.map((d, i) => (
                <div key={i} className="kcal-col">
                  <div className="kcal-bar-wrap">
                    <div className="kcal-bar" style={{ height: `${(d.kcal / maxKcal) * 100}%` }} title={`${Math.round(d.kcal)} kcal`} />
                    <div className="kcal-target" style={{ bottom: `${(2000 / maxKcal) * 100}%` }} />
                  </div>
                  <span className="tiny">{DAY_NAMES[i].slice(0, 3)}</span>
                  <span className="tiny muted">{Math.round(d.kcal)}</span>
                </div>
              ))}
            </div>
            <div className="macro-days">
              {nutrition.days.map((d, i) => d.kcal > 0 && (
                <div key={i} className="macro-day"><span className="tiny">{DAY_NAMES[i].slice(0, 3)}</span><MacroSplit n={d} /></div>
              ))}
            </div>
            <div className="segmented">
              <button type="button" className={view === 'average' ? 'on' : ''} onClick={() => setView('average')}>Daily average</button>
              <button type="button" className={view === 'total' ? 'on' : ''} onClick={() => setView('total')}>Week total</button>
              <button type="button" className={view === 'table' ? 'on' : ''} onClick={() => setView('table')}>By day</button>
            </div>
            {view === 'average' && <NutritionPanel nutrition={average} title={`Daily average (${daysForAvg} planned day${daysForAvg === 1 ? '' : 's'})`} />}
            {view === 'total' && <NutritionPanel nutrition={nutrition.total} title="Week total" days={7} />}
            {view === 'table' && <DayTable days={nutrition.days} />}
          </>
        )}
      </section>
    </div>
  )
}

function DayTable({ days }) {
  return (
    <div className="table-wrap">
      <table className="day-table">
        <thead><tr><th>Nutrient</th>{DAY_NAMES.map((d) => <th key={d}>{d.slice(0, 3)}</th>)}<th>DV</th></tr></thead>
        <tbody>
          {NUTRIENTS.map((n) => (
            <tr key={n.key}>
              <td>{n.label} <span className="tiny muted">{n.unit}</span></td>
              {days.map((d, i) => {
                const pct = d[n.key] / n.dv
                return <td key={i} className={d.kcal === 0 ? 'muted' : pct >= 1 ? 'met' : pct < 0.5 ? 'low' : ''}>{d[n.key] >= 10 ? Math.round(d[n.key]) : Math.round(d[n.key] * 10) / 10}</td>
              })}
              <td className="muted">{n.dv}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RecipePicker({ title, recipes, saved, meal, onClose, onPick }) {
  const [q, setQ] = useState('')
  const [onlyMeal, setOnlyMeal] = useState(true)
  const [onlySaved, setOnlySaved] = useState(false)
  const dietFilter = useDietFilter()
  const list = recipes.filter((r) => {
    if (onlyMeal && meal !== 'snack' && !(r.meal || []).includes(meal)) return false
    if (onlySaved && !saved.includes(r.id)) return false
    if (q && !r.title.toLowerCase().includes(q.toLowerCase())) return false
    return matchesDiets(analyze(r).tags, dietFilter.required)
  })
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Choose a recipe">
        <div className="section-head">
          <h2>Add to {title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="toolbar">
          <input autoFocus type="search" placeholder="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="check small"><input type="checkbox" checked={onlyMeal} onChange={(e) => setOnlyMeal(e.target.checked)} /> {meal} recipes</label>
          <label className="check small"><input type="checkbox" checked={onlySaved} onChange={(e) => setOnlySaved(e.target.checked)} /> Saved only</label>
        </div>
        {dietFilter.required.length > 0 && <p className="tiny muted">Matching your diet filter. Change it on the Recipes page.</p>}
        <ul className="picker-list">
          {list.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => onPick(r)}>
                <span>{r.title}</span>
                <span className="tiny muted">{Math.round(analyze(r).perServing.kcal)} kcal · serves {r.servings}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="muted small">No matches.</li>}
        </ul>
      </div>
    </div>
  )
}
