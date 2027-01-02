import { Link } from 'react-router-dom'
import { analyze, pnwIngredients, seasonality, usesForaged } from '../lib/recipes.js'
import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import DietTags from './DietTags.jsx'
import { placeholders } from '../lib/components.js'
import { useData } from '../state/DataContext.jsx'

export default function RecipeCard({ recipe, month, required = [], matched = [], extras = [] }) {
  const { saved, toggleSaved } = useData()
  const { perServing, tags } = analyze(recipe)
  const season = month ? seasonality(recipe, month) : null
  const isSaved = saved.includes(recipe.id)
  return (
    <article className="card recipe-card">
      <div className="recipe-card-head">
        <Link to={`/recipe/${recipe.id}`} className="recipe-title">{recipe.title}</Link>
        <button type="button" className={`icon-button ${isSaved ? 'saved' : ''}`} onClick={() => toggleSaved(recipe.id)}
          aria-label={isSaved ? 'Remove from saved' : 'Save recipe'} title={isSaved ? 'Saved' : 'Save'}>
          {isSaved ? '★' : '☆'}
        </button>
      </div>
      <p className="muted small">{recipe.description}</p>
      <div className="meta small">
        <span>{Math.round(perServing.kcal)} kcal</span>
        <span>{Math.round(perServing.protein)} g protein</span>
        {recipe.minutes > 0 && <span>{recipe.minutes} min</span>}
        {recipe.rating && <span title={`${recipe.rating.count.toLocaleString()} ratings on ${recipe.citation?.name || 'the source site'}`}>★ {recipe.rating.value.toFixed(1)} ({recipe.rating.count.toLocaleString()})</span>}
        <span>serves {recipe.servings}</span>
        {pnwIngredients(recipe).length > 0 && <span className="badge badge-pnw" title={`PNW: ${pnwIngredients(recipe).map((i) => i.name).join(', ')}`}>PNW</span>}
        {usesForaged(recipe) && <span className="badge badge-forage">foraged</span>}
        {recipe.chef && <span className="badge badge-chef" title="Recipe by a Michelin-starred chef">{recipe.chef}</span>}
        {recipe.source === 'user' && <span className="badge">mine</span>}
        {recipe.book?.title && <span className="badge badge-book" title={`From ${recipe.book.title}`}>cookbook</span>}
        {recipe.source === 'friend' && <span className="badge">from {recipe.ownerName || 'a friend'}</span>}
      </div>
      {season && (
        <div className="season-bar" title={`${Math.round(season.score * 100)}% of fresh ingredients in season`}>
          <div style={{ width: `${season.score * 100}%` }} />
        </div>
      )}
      {(matched.length > 0 || extras.length > 0) && (
        <p className="small">
          Uses {[...matched, ...extras].map((id) => INGREDIENT_BY_ID[id]?.name.toLowerCase()).join(', ')}
        </p>
      )}
      <DietTags tags={tags} highlight={required} max={6} open={placeholders(recipe.components, recipe.ingredients)} />
    </article>
  )
}
