import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DAY_NAMES, formatWeek, shiftWeek, weekKeyFor } from '../lib/week.js'
import { groceryList } from '../lib/plan.js'
import { useData } from '../state/DataContext.jsx'

export default function Grocery() {
  const { plans, recipeById, grocery, setGroceryChecked, unitSystem } = useData()
  const [params, setParams] = useSearchParams()
  const week = params.get('week') || weekKeyFor()
  const entries = useMemo(() => plans[week]?.entries || [], [plans, week])
  const [excluded, setExcluded] = useState([])
  const [hideStaples, setHideStaples] = useState(false)
  const [copied, setCopied] = useState(false)
  const checked = grocery[week] || []

  const included = entries.filter((e) => !excluded.includes(e.id))
  const groups = useMemo(() => groceryList(included, recipeById, unitSystem), [included, recipeById, unitSystem])
  const visibleGroups = hideStaples ? groups.filter((g) => g.cat !== 'pantry') : groups

  const toggle = (id) => setGroceryChecked(week, checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id])

  const copy = async () => {
    const text = visibleGroups.map((g) => `${g.label}\n${g.items.filter((i) => !checked.includes(i.id)).map((i) => `- ${i.name}: ${i.amount}`).join('\n')}`).join('\n\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="grocery">
      <div className="section-head">
        <h1>Grocery list</h1>
        <div className="week-nav">
          <button type="button" className="icon-button" onClick={() => setParams({ week: shiftWeek(week, -1) })} aria-label="Previous week">‹</button>
          <span>{formatWeek(week)}</span>
          <button type="button" className="icon-button" onClick={() => setParams({ week: shiftWeek(week, 1) })} aria-label="Next week">›</button>
        </div>
        <div className="actions">
          <Link to={`/planner?week=${week}`} className="button secondary">Meal plan</Link>
          {groups.length > 0 && <button type="button" className="button" onClick={copy}>{copied ? 'Copied!' : 'Copy list'}</button>}
        </div>
      </div>
      {entries.length === 0 ? <p className="muted">Nothing planned this week. <Link to={`/planner?week=${week}`}>Plan some meals</Link> and your list builds itself.</p> : (
        <div className="recipe-layout">
          <div>
            <label className="check small"><input type="checkbox" checked={hideStaples} onChange={(e) => setHideStaples(e.target.checked)} /> Hide pantry staples</label>
            {visibleGroups.map((g) => (
              <section key={g.cat} className="card grocery-group">
                <h3>{g.label}</h3>
                <ul>
                  {g.items.map((i) => (
                    <li key={i.id} className={checked.includes(i.id) ? 'done' : ''}>
                      <label className="check">
                        <input type="checkbox" checked={checked.includes(i.id)} onChange={() => toggle(i.id)} />
                        <span><strong>{i.name}</strong> <span className="muted">{i.amount}</span></span>
                      </label>
                      <div className="tiny muted">{i.recipes.join(', ')}</div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <aside className="card">
            <h3>Recipes on this list</h3>
            <ul className="plain">
              {entries.map((e) => {
                const r = recipeById[e.recipeId]
                if (!r) return null
                return (
                  <li key={e.id}>
                    <label className="check small">
                      <input type="checkbox" checked={!excluded.includes(e.id)} onChange={() => setExcluded((x) => (x.includes(e.id) ? x.filter((y) => y !== e.id) : [...x, e.id]))} />
                      <span>{r.title} <span className="tiny muted">{DAY_NAMES[e.day].slice(0, 3)} {e.meal}, {e.servings} serv</span></span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </aside>
        </div>
      )}
    </div>
  )
}
