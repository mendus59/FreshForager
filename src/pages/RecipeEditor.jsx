import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { INGREDIENTS, INGREDIENT_BY_ID } from '../data/ingredients.js'
import { UNIT_OPTIONS } from '../lib/units.js'
import { recipeNutrition } from '../lib/nutrition.js'
import { dietTags } from '../lib/diets.js'
import { useData } from '../state/DataContext.jsx'
import DietTags from '../components/DietTags.jsx'
import NutritionPanel from '../components/NutritionPanel.jsx'
import BookPicker from '../components/BookPicker.jsx'
import { bookLabel } from '../lib/books.js'

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'side', 'appetizer', 'dessert']
const SORTED = [...INGREDIENTS].sort((a, b) => a.name.localeCompare(b.name))
const BY_NAME = Object.fromEntries(INGREDIENTS.map((i) => [i.name.toLowerCase(), i.id]))

// A draft from the photo scanner or a web page: unmatched ingredients keep the original name so the
// person can pick the closest catalog match.
function fromDraft(d) {
  const { ocrText: _ocr, fromWeb: _web, ...rest } = d
  return {
    ...blank(),
    ...rest,
    ingredients: d.ingredients.length
      ? d.ingredients.map((x) => ({ ingredientId: x.ingredientId, qty: x.qty, unit: x.unit, prep: x.prep, original: x.original, ...(x.ingredientId ? {} : { text: x.name }) }))
      : blank().ingredients,
  }
}

const blank = () => ({ title: '', description: '', servings: 4, minutes: 30, meal: ['dinner'], styles: [], shared: false, ingredients: [{ ingredientId: '', qty: 1, unit: 'g', prep: '' }], steps: [] })

export default function RecipeEditor() {
  const { id } = useParams()
  return <RecipeEditorInner key={id || 'new'} />
}

function RecipeEditorInner() {
  const { id } = useParams()
  const { recipeById, saveRecipe, user } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const existing = id ? recipeById[id] : null
  const draft = !existing ? location.state?.draft : null
  const [r, setR] = useState(() => (existing ? { ...existing, ingredients: existing.ingredients.map((x) => ({ ...x })) } : draft ? fromDraft(draft) : blank()))
  const [book, setBook] = useState(() => existing?.book || null)
  const [page, setPage] = useState(() => existing?.book?.page || '')
  const [stepsText, setStepsText] = useState(() => (existing?.steps || draft?.steps || []).join('\n'))
  const [errors, setErrors] = useState([])

  const update = (patch) => setR((x) => ({ ...x, ...patch }))
  const setRow = (i, patch) => setR((x) => ({ ...x, ingredients: x.ingredients.map((row, j) => (j === i ? { ...row, ...patch } : row)) }))
  const addRow = () => setR((x) => ({ ...x, ingredients: [...x.ingredients, { ingredientId: '', qty: 1, unit: 'g', prep: '' }] }))
  const removeRow = (i) => setR((x) => ({ ...x, ingredients: x.ingredients.filter((_, j) => j !== i) }))
  const toggleIn = (key, v) => setR((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : [...x[key], v] }))

  const preview = useMemo(() => {
    const valid = { ...r, servings: Number(r.servings) || 1, ingredients: r.ingredients.filter((x) => x.ingredientId).map((x) => ({ ...x, qty: Number(x.qty) || 0 })) }
    const res = recipeNutrition(valid)
    return { ...res, tags: dietTags(res.rows, res.perServing, r.styles) }
  }, [r])

  if (id && !existing) return <p>Recipe not found.</p>
  if (existing && existing.source !== 'user') return <p>You can only edit your own recipes. <Link to={`/recipe/${id}`}>Back</Link></p>

  const submit = (e) => {
    e.preventDefault()
    const errs = []
    if (!r.title.trim()) errs.push('Add a title.')
    if (r.ingredients.some((x) => x.text && !x.ingredientId)) errs.push('Pick each ingredient from the list.')
    const ingredients = r.ingredients.filter((x) => x.ingredientId).map((x) => ({ ingredientId: x.ingredientId, qty: Number(x.qty) || 0, unit: x.unit, prep: x.prep || '' }))
    if (!ingredients.length) errs.push('Add at least one ingredient.')
    if (r.scanned && !book?.title) errs.push('Add the cookbook this recipe is from.')
    setErrors(errs)
    if (errs.length) return
    const steps = stepsText.split('\n').map((s) => s.trim()).filter(Boolean)
    const savedBook = book?.title ? { ...book, page: String(page).trim() } : null
    const name = savedBook ? bookLabel(savedBook) + (savedBook.page ? `, p. ${savedBook.page}` : '') : r.citation?.name?.trim() || ''
    const url = savedBook ? savedBook.url || '' : r.citation?.url?.trim() || ''
    const citation = name || url ? { name, url } : null
    const savedId = saveRecipe({ ...r, book: savedBook, citation, title: r.title.trim(), servings: Number(r.servings) || 1, minutes: Number(r.minutes) || 0, ingredients, steps, id: existing?.id })
    navigate(`/recipe/${savedId}`)
  }

  return (
    <form className="editor" onSubmit={submit}>
      <h1>{existing ? 'Edit recipe' : r.scanned ? 'Review scanned recipe' : draft?.fromWeb ? 'Review recipe' : 'New recipe'}</h1>
      {r.scanned && !existing && (
        <p className="notice small">
          Check what was read from your photo: fix the title and amounts, pick a catalog match for anything marked in red
          (or remove it), and tidy the steps. Then tell us which cookbook it's from.
        </p>
      )}
      {draft?.fromWeb && (
        <p className="notice small">
          Check what was read from the page, and pick a catalog match for any ingredient marked in red (or remove it).
          Nothing is saved until you press Save recipe.
        </p>
      )}
      {errors.length > 0 && <div className="notice error">{errors.map((x) => <div key={x}>{x}</div>)}</div>}
      <div className="recipe-layout">
        <div>
          <section className="card form-grid">
            <label className="wide">Title<input value={r.title} onChange={(e) => update({ title: e.target.value })} required /></label>
            <label className="wide">Description<input value={r.description} onChange={(e) => update({ description: e.target.value })} /></label>
            {!book && <>
            <label>Source (if adapted)<input placeholder="e.g. Serious Eats" value={r.citation?.name || ''} onChange={(e) => update({ citation: { ...r.citation, name: e.target.value } })} /></label>
            <label>Source link<input type="url" placeholder="https://…" value={r.citation?.url || ''} onChange={(e) => update({ citation: { ...r.citation, url: e.target.value } })} /></label>
            </>}
            <label>Servings<input type="number" min="1" value={r.servings} onChange={(e) => update({ servings: e.target.value })} /></label>
            <label>Minutes<input type="number" min="0" value={r.minutes} onChange={(e) => update({ minutes: e.target.value })} /></label>
            <fieldset className="wide">
              <legend>Meal</legend>
              {MEAL_TYPES.map((m) => <label key={m} className="check"><input type="checkbox" checked={r.meal.includes(m)} onChange={() => toggleIn('meal', m)} /> {m}</label>)}
            </fieldset>
            <fieldset className="wide">
              <legend>Style</legend>
              <label className="check"><input type="checkbox" checked={r.styles.includes('mediterranean')} onChange={() => toggleIn('styles', 'mediterranean')} /> Mediterranean</label>
              <span className="tiny muted"> Other diet tags (vegan, keto, gluten-free…) are worked out from the ingredients.</span>
            </fieldset>
            {user && (
              <label className="check wide"><input type="checkbox" checked={!!r.shared} onChange={(e) => update({ shared: e.target.checked })} /> Share with friends (anyone who has added you can see it)</label>
            )}
          </section>

          <BookPicker book={book} onChange={setBook} page={page} onPageChange={setPage} required={!!r.scanned} />

          <section className="card">
            <h2>Ingredients</h2>
            <div className="ing-rows">
              {r.ingredients.map((row, i) => (
                <div key={i} className="ing-row-wrap">
                <div className="ing-row">
                  <input type="number" min="0" step="any" value={row.qty} onChange={(e) => setRow(i, { qty: e.target.value })} aria-label="Quantity" />
                  <select value={row.unit} onChange={(e) => setRow(i, { unit: e.target.value })} aria-label="Unit">
                    {UNIT_OPTIONS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <input
                    list="ingredient-options"
                    placeholder="Search ingredients…"
                    aria-label="Ingredient"
                    className={row.text && !row.ingredientId ? 'invalid' : ''}
                    value={row.text ?? (INGREDIENT_BY_ID[row.ingredientId]?.name || '')}
                    onChange={(e) => setRow(i, { text: e.target.value, ingredientId: BY_NAME[e.target.value.trim().toLowerCase()] || '' })}
                  />
                  <input placeholder="prep (optional)" value={row.prep} onChange={(e) => setRow(i, { prep: e.target.value })} aria-label="Preparation" />
                  <button type="button" className="icon-button" onClick={() => removeRow(i)} aria-label="Remove ingredient">×</button>
                </div>
                {row.original && <div className="tiny muted">{draft?.fromWeb ? 'On the page' : 'Printed'}: {row.original}</div>}
                </div>
              ))}
            </div>
            <datalist id="ingredient-options">{SORTED.map((x) => <option key={x.id} value={x.name} />)}</datalist>
            <button type="button" className="button secondary" onClick={addRow}>+ Ingredient</button>
            <p className="tiny muted">Can't find an ingredient? Pick the closest match so nutrition stays accurate.</p>
          </section>

          <section className="card">
            <h2>Method</h2>
            <textarea rows={8} placeholder="One step per line" value={stepsText} onChange={(e) => setStepsText(e.target.value)} />
          </section>
          <div className="actions">
            <button type="submit" className="button">Save recipe</button>
            <Link to={existing ? `/recipe/${existing.id}` : '/my-recipes'} className="button secondary">Cancel</Link>
          </div>
        </div>
        <div>
          <section className="card">
            <h3>Diet tags</h3>
            <DietTags tags={preview.tags} />
          </section>
          <NutritionPanel nutrition={preview.perServing} title="Nutrition per serving" compact />
        </div>
      </div>
    </form>
  )
}
