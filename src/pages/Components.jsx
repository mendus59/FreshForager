import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { COMPONENT_TYPES } from '../lib/components.js'
import { ingredientTags } from '../lib/diets.js'
import { useData } from '../state/DataContext.jsx'
import DietTags from '../components/DietTags.jsx'

// Parts saved on their own (a dough, a sauce), to use inside other recipes.
export default function Components() {
  const { myComponents, deleteRecipe, user } = useData()
  const navigate = useNavigate()
  const [picked, setPicked] = useState([])
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const chosen = picked.map((id) => myComponents.find((c) => c.id === id)).filter(Boolean)
  const sorted = [...myComponents].sort((a, b) => COMPONENT_TYPES.indexOf(a.type) - COMPONENT_TYPES.indexOf(b.type) || a.title.localeCompare(b.title))

  const combine = () => {
    const ids = chosen.map((_, i) => `c${i + 1}`)
    const tag = (i) => (x) => ({ ...x, comp: ids[i] })
    navigate('/my-recipes/new', {
      state: {
        draft: {
          title: '',
          servings: chosen[0].servings || 4,
          components: chosen.map((c, i) => ({ id: ids[i], name: c.title, type: c.type, ...(c.citation ? { citation: c.citation } : {}) })),
          ingredients: chosen.flatMap((c, i) => c.ingredients.map(tag(i))),
          steps: chosen.flatMap((c) => c.steps),
          stepComps: chosen.flatMap((c, i) => c.steps.map(() => ids[i])),
        },
      },
    })
  }

  return (
    <div>
      <Link to="/my-recipes" className="small">← My recipes</Link>
      <div className="section-head">
        <h1>My components</h1>
        <div className="actions">
          {chosen.length > 1 && <button type="button" className="button" onClick={combine}>Combine {chosen.length} into a recipe</button>}
          <Link to="/my-recipes/new" state={{ draft: { kind: 'component', type: 'sauce', title: '', meal: [], ingredients: [], steps: [] } }} className="button secondary">+ Add a component</Link>
        </div>
      </div>
      <p className="muted">
        Doughs, sauces, toppings and other parts you've saved. Use them to replace a part of any recipe that has components,
        or select two or more to combine into a new recipe. Recipes get their own copy, so editing one here doesn't change them.
      </p>
      {!user && <p className="notice small">You're not signed in, so your components are stored on this device only.</p>}
      {sorted.length === 0 ? <p className="muted">Nothing saved yet. Open a recipe and use Save next to one of its parts.</p> : (
        <ul className="component-list">
          {sorted.map((c) => (
            <li key={c.id} className="card">
              <div className="component-title">
                <label className="check"><input type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} /> <strong>{c.title}</strong> <span className="badge">{c.type}</span></label>
                <div className="actions small">
                  <Link to={`/my-recipes/${c.id}/edit`}>Edit</Link>
                  <button type="button" className="link-button" onClick={() => deleteRecipe(c.id)}>Delete</button>
                </div>
              </div>
              {c.makes && <div className="small muted">{c.makes}</div>}
              <div className="small">{c.ingredients.map((x) => INGREDIENT_BY_ID[x.ingredientId]?.name.toLowerCase()).filter(Boolean).join(', ')}</div>
              <DietTags tags={ingredientTags(c.ingredients)} />
              {c.citation?.url && /^https?:/.test(c.citation.url) && <div className="tiny muted">From <a href={c.citation.url} target="_blank" rel="noopener noreferrer">{c.citation.name || c.citation.url}</a></div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
