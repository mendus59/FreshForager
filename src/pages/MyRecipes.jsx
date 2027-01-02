import { Link } from 'react-router-dom'
import { useData } from '../state/DataContext.jsx'
import { currentMonth } from '../lib/season.js'
import RecipeCard from '../components/RecipeCard.jsx'

export default function MyRecipes() {
  const { myRecipes, saved, recipeById, user } = useData()
  const savedRecipes = saved.map((id) => recipeById[id]).filter(Boolean)
  const month = currentMonth()
  return (
    <div>
      <div className="section-head">
        <h1>My recipes</h1>
        <div className="actions">
          <Link to="/my-recipes/import" className="button secondary">🔗 Add from a link</Link>
          <Link to="/my-recipes/scan" className="button secondary">📷 Scan from a cookbook</Link>
          <Link to="/my-recipes/components" className="button secondary">My components</Link>
          <Link to="/my-recipes/new" className="button">+ Add a recipe</Link>
        </div>
      </div>
      {!user && <p className="notice small">You're not signed in, so your recipes and saves are stored on this device only.</p>}
      {myRecipes.length === 0 ? <p className="muted">You haven't added any recipes yet.</p> : (
        <div className="recipe-grid">{myRecipes.map((r) => <RecipeCard key={r.id} recipe={{ ...r, source: 'user' }} month={month} />)}</div>
      )}
      <h2>Saved</h2>
      {savedRecipes.length === 0 ? <p className="muted">Tap ☆ on any recipe to save it here.</p> : (
        <div className="recipe-grid">{savedRecipes.map((r) => <RecipeCard key={r.id} recipe={r} month={month} />)}</div>
      )}
    </div>
  )
}
