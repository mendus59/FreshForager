import { NUTRIENTS } from '../data/nutrients.js'
import { netCarbs } from '../lib/nutrition.js'

function fmt(v, unit) {
  if (unit === 'kcal' || unit === 'mg' || v >= 10) return Math.round(v).toLocaleString()
  return (Math.round(v * 10) / 10).toString()
}

// Shows nutrition with % daily value. `days` scales the daily value (e.g. 7 for a week).
export default function NutritionPanel({ nutrition, title = 'Nutrition', days = 1, compact = false }) {
  const macros = NUTRIENTS.filter((n) => n.group !== 'micro')
  const micros = NUTRIENTS.filter((n) => n.group === 'micro')
  const row = (n) => {
    const v = nutrition[n.key] || 0
    const pct = (v / (n.dv * days)) * 100
    return (
      <div className="nut-row" key={n.key}>
        <span className="nut-label">{n.label}</span>
        <span className="nut-val">{fmt(v, n.unit)} {n.unit}</span>
        <span className="nut-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, pct)}%` }} className={pct > 100 ? 'over' : ''} /></span>
        <span className="nut-pct">{Math.round(pct)}%</span>
      </div>
    )
  }
  return (
    <section className={`nutrition ${compact ? 'compact' : ''}`}>
      <h3>{title}</h3>
      <div className="macro-split">
        <MacroSplit n={nutrition} />
        <span className="small muted">Net carbs {fmt(netCarbs(nutrition), 'g')} g</span>
      </div>
      <div className="nut-group">{macros.map(row)}</div>
      <h4>Vitamins & minerals</h4>
      <div className="nut-group">{micros.map(row)}</div>
      <p className="muted tiny">% of daily value{days > 1 ? ` over ${days} days` : ''}, based on a 2,000 kcal diet. Values are estimates from USDA data.</p>
    </section>
  )
}

export function MacroSplit({ n }) {
  const p = (n.protein || 0) * 4
  const c = (n.carbs || 0) * 4
  const f = (n.fat || 0) * 9
  const total = p + c + f || 1
  return (
    <div className="macro-split-bar" title="Calories from protein / carbs / fat">
      <span className="m-p" style={{ width: `${(p / total) * 100}%` }}>{Math.round((p / total) * 100)}% P</span>
      <span className="m-c" style={{ width: `${(c / total) * 100}%` }}>{Math.round((c / total) * 100)}% C</span>
      <span className="m-f" style={{ width: `${(f / total) * 100}%` }}>{Math.round((f / total) * 100)}% F</span>
    </div>
  )
}
