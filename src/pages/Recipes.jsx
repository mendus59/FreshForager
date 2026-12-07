import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { analyze, pnwIngredients, seasonality, usesForaged } from '../lib/recipes.js'
import { matchesDiets } from '../lib/diets.js'
import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { currentMonth } from '../lib/season.js'
import { useData } from '../state/DataContext.jsx'
import DietFilter, { useDietFilter } from '../components/DietFilter.jsx'
import RecipeCard from '../components/RecipeCard.jsx'

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'side', 'appetizer', 'dessert', 'drink']
const PAGE = 48

// Average rating pulled toward 4 when there are few ratings, so 5 stars from 3 people
// does not outrank 4.8 from 3,000. Recipes without a rating sort after rated ones.
function ratingScore(r) {
  if (!r.rating) return 0
  const { value, count } = r.rating
  return (value * count + 4 * 20) / (count + 20)
}

export default function Recipes() {
  const { allRecipes, saved, importedLoading } = useData()
  const dietFilter = useDietFilter()
  const [q, setQ] = useState('')
  const [meal, setMeal] = useState('')
  const [source, setSource] = useState('all')
  const [seasonalOnly, setSeasonalOnly] = useState(false)
  const [forageOnly, setForageOnly] = useState(false)
  const [pnwOnly, setPnwOnly] = useState(false)
  const [sort, setSort] = useState('season')
  const [chef, setChef] = useState('')
  const [shown, setShown] = useState(PAGE)
  const chefs = useMemo(() => [...new Set(allRecipes.map((r) => r.chef).filter(Boolean))].sort(), [allRecipes])
  const month = currentMonth()

  const filterKey = [q, meal, chef, source, seasonalOnly, forageOnly, pnwOnly, sort, dietFilter.required.join()].join('|')
  const [lastKey, setLastKey] = useState(filterKey)
  if (filterKey !== lastKey) {
    setLastKey(filterKey)
    setShown(PAGE)
  }

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return allRecipes
      .filter((r) => {
        if (source === 'saved' && !saved.includes(r.id)) return false
        if (source === 'mine' && r.source !== 'user') return false
        if (source === 'friends' && r.source !== 'friend') return false
        if (source === 'web' && !r.imported) return false
        if (source === 'house' && r.imported) return false
        if (meal && !(r.meal || []).includes(meal)) return false
        if (chef === 'any' ? !r.chef : chef && r.chef !== chef) return false
        if (forageOnly && !usesForaged(r)) return false
        if (pnwOnly && !pnwIngredients(r).length) return false
        if (seasonalOnly && seasonality(r, month).score < 0.75) return false
        if (term) {
          const hay = [r.title, r.description, r.chef || '', ...r.ingredients.map((i) => INGREDIENT_BY_ID[i.ingredientId]?.name || '')].join(' ').toLowerCase()
          if (!hay.includes(term)) return false
        }
        return matchesDiets(analyze(r).tags, dietFilter.required)
      })
      .sort((a, b) => {
        if (sort === 'kcal') return analyze(a).perServing.kcal - analyze(b).perServing.kcal
        if (sort === 'protein') return analyze(b).perServing.protein - analyze(a).perServing.protein
        if (sort === 'time') return (a.minutes || 999) - (b.minutes || 999)
        if (sort === 'rating') return ratingScore(b) - ratingScore(a)
        return seasonality(b, month).score - seasonality(a, month).score
      })
  }, [allRecipes, saved, q, meal, chef, source, seasonalOnly, forageOnly, pnwOnly, sort, month, dietFilter.required])

  return (
    <div>
      <div className="section-head">
        <h1>Recipes</h1>
        <Link to="/my-recipes/new" className="button">+ Add a recipe</Link>
      </div>
      <div className="toolbar">
        <input type="search" placeholder="Search recipes or ingredients" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={meal} onChange={(e) => setMeal(e.target.value)} aria-label="Meal">
          <option value="">Any meal</option>
          {MEAL_TYPES.map((m) => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}
        </select>
        <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
          <option value="all">All recipes</option>
          <option value="saved">Saved</option>
          <option value="mine">My recipes</option>
          <option value="friends">Friends' recipes</option>
          <option value="web">From recipe sites</option>
          <option value="house">FreshForager & chef recipes</option>
        </select>
        {chefs.length > 0 && (
          <select value={chef} onChange={(e) => setChef(e.target.value)} aria-label="Chef">
            <option value="">Any chef</option>
            <option value="any">Michelin chefs only</option>
            {chefs.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="season">Most in season</option>
          <option value="rating">Highest rated</option>
          <option value="time">Quickest</option>
          <option value="kcal">Fewest calories</option>
          <option value="protein">Most protein</option>
        </select>
        <label className="check small"><input type="checkbox" checked={seasonalOnly} onChange={(e) => setSeasonalOnly(e.target.checked)} /> In season now</label>
        <label className="check small"><input type="checkbox" checked={pnwOnly} onChange={(e) => setPnwOnly(e.target.checked)} /> PNW ingredients</label>
        <label className="check small"><input type="checkbox" checked={forageOnly} onChange={(e) => setForageOnly(e.target.checked)} /> Uses foraged foods</label>
      </div>
      <DietFilter filter={dietFilter} />
      <p className="muted small">
        {list.length.toLocaleString()} recipe{list.length === 1 ? '' : 's'}
        {importedLoading && ' (loading recipes from recipe sites…)'}
      </p>
      <div className="recipe-grid">
        {list.slice(0, shown).map((r) => <RecipeCard key={r.id} recipe={r} month={month} required={dietFilter.required} />)}
      </div>
      {list.length > shown && (
        <p className="center">
          <button type="button" className="button" onClick={() => setShown(shown + PAGE)}>
            Show more ({(list.length - shown).toLocaleString()} left)
          </button>
        </p>
      )}
    </div>
  )
}
