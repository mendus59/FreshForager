import { Link, useParams } from 'react-router-dom'
import { INGREDIENT_BY_ID, CATEGORIES } from '../data/ingredients.js'
import { currentMonth } from '../lib/season.js'
import { substitutesFor } from '../data/substitutions.js'
import { useData } from '../state/DataContext.jsx'
import SeasonStrip from '../components/SeasonStrip.jsx'
import NutritionPanel from '../components/NutritionPanel.jsx'
import RecipeCard from '../components/RecipeCard.jsx'

export default function Ingredient() {
  const { id } = useParams()
  const { allRecipes } = useData()
  const ing = INGREDIENT_BY_ID[id]
  if (!ing) return <p>Ingredient not found. <Link to="/">Back to explore</Link></p>
  const month = currentMonth()
  const recipes = allRecipes.filter((r) => r.ingredients.some((x) => x.ingredientId === id))
  const subs = substitutesFor(id)
  return (
    <div className="ingredient-page">
      <Link to="/" className="small">← Explore</Link>
      <h1>{ing.name}</h1>
      <p className="muted">
        {CATEGORIES[ing.cat]}
        {ing.pnw && <span className="badge badge-pnw">Pacific Northwest</span>}
        {ing.forage && <span className="badge badge-forage">foraged / wild harvest</span>}
        {ing.staple && <span className="badge">pantry staple</span>}
      </p>
      {!ing.staple && <SeasonStrip months={ing.months} current={month} />}
      {ing.note && <p className={ing.forage ? 'notice' : ''}>{ing.note}</p>}
      <div className="two-col">
        <div>
          <h3>Pairs well with</h3>
          <div className="ing-chips">
            {ing.pairs.map((p) => <Link key={p} to={`/ingredient/${p}`} className="chip">{INGREDIENT_BY_ID[p].name}</Link>)}
          </div>
          {subs.length > 0 && (
            <>
              <h3>Common substitutes</h3>
              <ul>
                {subs.map((s) => <li key={s.id}><Link to={`/ingredient/${s.id}`}>{INGREDIENT_BY_ID[s.id].name}</Link>{s.note ? ` – ${s.note}` : ''}</li>)}
              </ul>
            </>
          )}
        </div>
        <div>
          <NutritionPanel nutrition={ing.nutrition} title="Nutrition per 100 g" compact />
          <p className="tiny muted">
            {ing.usda ? <>Source: USDA SR28 #{ing.usda.ndb}, “{ing.usda.desc}”.</> : 'Estimated values; this food is not in the USDA database.'}
          </p>
        </div>
      </div>
      {recipes.length > 0 && (
        <>
          <h2>Recipes with {ing.name.toLowerCase()}</h2>
          <div className="recipe-grid">
            {recipes.map((r) => <RecipeCard key={r.id} recipe={r} month={month} />)}
          </div>
        </>
      )}
    </div>
  )
}
