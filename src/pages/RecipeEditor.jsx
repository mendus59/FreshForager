import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { INGREDIENTS, INGREDIENT_BY_ID } from '../data/ingredients.js'
import { UNIT_OPTIONS } from '../lib/units.js'
import { recipeNutrition } from '../lib/nutrition.js'
import { dietTags } from '../lib/diets.js'
import { useData } from '../state/DataContext.jsx'
import DietTags, { ComponentTags } from '../components/DietTags.jsx'
import NutritionPanel from '../components/NutritionPanel.jsx'
import BookPicker from '../components/BookPicker.jsx'
import { bookLabel } from '../lib/books.js'
import { COMPONENT_TYPES, asReplacement, placeholders } from '../lib/components.js'
import { newId } from '../lib/id.js'

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'side', 'appetizer', 'dessert']
const SORTED = [...INGREDIENTS].sort((a, b) => a.name.localeCompare(b.name))
const BY_NAME = Object.fromEntries(INGREDIENTS.map((i) => [i.name.toLowerCase(), i.id]))

// A draft from the photo scanner or a web page: unmatched ingredients keep the original name so the
// person can pick the closest catalog match.
function fromDraft(d) {
  const { ocrText: _ocr, fromWeb: _web, partsGuessed: _guess, ...rest } = d
  return {
    ...blank(),
    ...rest,
    ingredients: d.ingredients.length
      ? d.ingredients.map((x) => ({ ingredientId: x.ingredientId, qty: x.qty, unit: x.unit, prep: x.prep, original: x.original, ...(x.comp ? { comp: x.comp } : {}), ...(x.ingredientId ? {} : { text: x.name }) }))
      : blank().ingredients,
  }
}

// Steps as editable text for each component ('' when the recipe isn't split).
function stepsByPart({ steps = [], stepComps = [], components = [] }) {
  const out = components.length ? Object.fromEntries(components.map((c) => [c.id, ''])) : { '': '' }
  steps.forEach((s, i) => {
    const id = components.length ? (stepComps[i] in out ? stepComps[i] : components[components.length - 1].id) : ''
    out[id] += (out[id] ? '\n' : '') + s
  })
  return out
}
const splitSteps = (text) => (text || '').split('\n').map((s) => s.trim()).filter(Boolean)

const blank = () => ({ title: '', description: '', servings: 4, minutes: 30, meal: ['dinner'], styles: [], shared: false, ingredients: [{ ingredientId: '', qty: 1, unit: 'g', prep: '' }], steps: [] })

export default function RecipeEditor() {
  const { id } = useParams()
  return <RecipeEditorInner key={id || 'new'} />
}

function RecipeEditorInner() {
  const { id } = useParams()
  const { recipeById, myComponents, saveRecipe, user } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const savedPart = id ? myComponents.find((c) => c.id === id) : null
  const existing = id ? recipeById[id] || savedPart : null
  const draft = !existing ? location.state?.draft : null
  const [r, setR] = useState(() => (existing ? { ...existing, ingredients: existing.ingredients.map((x) => ({ ...x })) } : draft ? fromDraft(draft) : blank()))
  // a saved component is edited here too, without the fields that only make sense for a dish
  const isPart = r.kind === 'component'
  const [book, setBook] = useState(() => existing?.book || draft?.book || null)
  const [page, setPage] = useState(() => (existing || draft)?.book?.page || '')
  const [stepsText, setStepsText] = useState(() => stepsByPart(existing || draft || {}))
  const [guessed, setGuessed] = useState(!!draft?.partsGuessed)
  const [loadingPart, setLoadingPart] = useState(null) // { id, error }
  const [errors, setErrors] = useState([])

  const update = (patch) => setR((x) => ({ ...x, ...patch }))
  const setRow = (i, patch) => setR((x) => ({ ...x, ingredients: x.ingredients.map((row, j) => (j === i ? { ...row, ...patch } : row)) }))
  const addRow = (comp) => setR((x) => ({ ...x, ingredients: [...x.ingredients, { ingredientId: '', qty: 1, unit: 'g', prep: '', ...(comp ? { comp } : {}) }] }))
  const removeRow = (i) => setR((x) => ({ ...x, ingredients: x.ingredients.filter((_, j) => j !== i) }))
  const toggleIn = (key, v) => setR((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : [...x[key], v] }))

  // ---- components ----
  const comps = r.components || []
  const setComp = (cid, patch) => setR((x) => ({ ...x, components: x.components.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }))
  // Everything in an undivided recipe becomes its first component.
  const splitFirst = (x) => (x.components?.length ? x : {
    ...x, components: [{ id: 'main', name: 'Main recipe', type: 'assembly' }], ingredients: x.ingredients.map((i) => ({ ...i, comp: 'main' })),
  })
  const splitSteps1 = (t) => (comps.length ? t : { main: t[''] || '' })
  const addComp = (c, rows = [], steps = []) => {
    const cid = newId('c')
    setR((x0) => {
      const empty = !x0.components?.length && !x0.ingredients.some((i) => i.ingredientId || i.text)
      const x = empty ? { ...x0, components: [], ingredients: [] } : splitFirst(x0)
      const last = x.components[x.components.length - 1]
      const at = last?.type === 'assembly' ? x.components.length - 1 : x.components.length // before the assembly
      return {
        ...x,
        components: [...x.components.slice(0, at), { ...c, id: cid }, ...x.components.slice(at)],
        ingredients: [...x.ingredients, ...(rows.length ? rows : [{ ingredientId: '', qty: 1, unit: 'g', prep: '' }]).map((i) => ({ ...i, comp: cid }))],
      }
    })
    setStepsText((t) => ({ ...splitSteps1(t), [cid]: steps.join('\n') }))
  }
  const addSaved = (saved) => {
    const c = asReplacement(saved)
    addComp({ name: c.name, type: c.type, ...(c.citation ? { citation: c.citation } : {}) }, c.ingredients, c.steps)
  }
  // Moves a component's ingredients and steps into its neighbour.
  const mergeComp = (cid) => {
    const i = comps.findIndex((c) => c.id === cid)
    const into = comps[i - 1] || comps[i + 1]
    if (!into) return unsplit()
    setR((x) => ({
      ...x,
      components: x.components.filter((c) => c.id !== cid).map((c) => ({ ...c, uses: (c.uses || []).filter((u) => u !== cid) })),
      ingredients: x.ingredients.map((row) => (row.comp === cid ? { ...row, comp: into.id } : row)),
    }))
    setStepsText(({ [cid]: own, ...t }) => ({ ...t, [into.id]: (comps[i - 1] ? [t[into.id], own] : [own, t[into.id]]).filter(Boolean).join('\n') }))
  }
  const removeComp = (cid) => {
    setR((x) => ({
      ...x,
      components: x.components.filter((c) => c.id !== cid).map((c) => ({ ...c, uses: (c.uses || []).filter((u) => u !== cid) })),
      ingredients: x.ingredients.filter((row) => row.comp !== cid),
    }))
    setStepsText(({ [cid]: _gone, ...t }) => t)
  }
  const unsplit = () => {
    setR((x) => ({ ...x, components: [], ingredients: x.ingredients.map(({ comp: _c, ...row }) => row) }))
    setStepsText((t) => ({ '': comps.map((c) => t[c.id]).filter(Boolean).join('\n') }))
    setGuessed(false)
  }
  const moveStep = (from, index, to) => setStepsText((t) => {
    const own = splitSteps(t[from])
    const [step] = own.splice(index, 1)
    return step ? { ...t, [from]: own.join('\n'), [to]: [...splitSteps(t[to]), step].join('\n') } : t
  })
  // Reads a component that the page only links to, such as "1 recipe pizza dough".
  const importLinked = async (c) => {
    setLoadingPart({ id: c.id })
    try {
      const { fetchRecipe } = await import('../lib/webRecipe.js')
      const d = await fetchRecipe(c.link)
      const factor = c.amount || 1
      const rows = d.ingredients.map((x) => ({ ingredientId: x.ingredientId, qty: Math.round(x.qty * factor * 1000) / 1000, unit: x.unit, prep: x.prep, original: x.original, comp: c.id, ...(x.ingredientId ? {} : { text: x.name }) }))
      setR((x) => ({
        ...x,
        components: x.components.map((y) => (y.id === c.id ? { ...y, link: '', citation: d.citation } : y)),
        ingredients: [...x.ingredients.filter((row) => row.comp !== c.id || row.ingredientId), ...rows],
      }))
      setStepsText((t) => ({ ...t, [c.id]: [t[c.id], ...d.steps].filter(Boolean).join('\n') }))
      setLoadingPart(null)
    } catch {
      setLoadingPart({ id: c.id, error: "We couldn't read that recipe. Add its ingredients here, or save without them and replace this part later." })
    }
  }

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
    const ingredients = r.ingredients.filter((x) => x.ingredientId).map((x) => ({ ingredientId: x.ingredientId, qty: Number(x.qty) || 0, unit: x.unit, prep: x.prep || '', ...(x.comp ? { comp: x.comp } : {}) }))
    if (!ingredients.length) errs.push('Add at least one ingredient.')
    if (r.scanned && !book?.title) errs.push('Add the cookbook this recipe is from.')
    setErrors(errs)
    if (errs.length) return
    // one part, or parts left empty, isn't a split recipe
    let components = comps.filter((c) => ingredients.some((x) => x.comp === c.id) || splitSteps(stepsText[c.id]).length || c.link)
    if (components.length < 2) components = []
    const kept = new Set(components.map((c) => c.id))
    components = components.map((c, i) => ({ ...c, name: c.name.trim() || `Part ${i + 1}`, uses: (c.uses || []).filter((u) => kept.has(u)) }))
    const steps = [], stepComps = []
    for (const k of comps.length ? comps.map((c) => c.id) : ['']) {
      for (const s of splitSteps(stepsText[k])) {
        steps.push(s)
        if (components.length) stepComps.push(k)
      }
    }
    const ordered = components.length
      ? components.flatMap((c) => ingredients.filter((x) => x.comp === c.id))
      : ingredients.map(({ comp: _c, ...x }) => x)
    const savedBook = book?.title ? { ...book, page: String(page).trim() } : null
    const name = savedBook ? bookLabel(savedBook) + (savedBook.page ? `, p. ${savedBook.page}` : '') : r.citation?.name?.trim() || ''
    const url = savedBook ? savedBook.url || '' : r.citation?.url?.trim() || ''
    const citation = name || url ? { name, url } : null
    const savedId = saveRecipe({ ...r, book: savedBook, citation, title: r.title.trim(), servings: Number(r.servings) || 1, minutes: Number(r.minutes) || 0, ingredients: ordered, steps, components, stepComps, id: existing?.id })
    navigate(isPart ? '/my-recipes/components' : `/recipe/${savedId}`)
  }

  return (
    <form className="editor" onSubmit={submit}>
      <h1>{isPart ? (existing ? 'Edit component' : 'New component') : existing ? 'Edit recipe' : r.scanned ? 'Review scanned recipe' : draft?.fromWeb ? 'Review recipe' : 'New recipe'}</h1>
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
            {isPart && <>
              <label>Type<TypeSelect value={r.type} onChange={(type) => update({ type })} /></label>
              <label>Makes<input placeholder="e.g. 2 pizzas" value={r.makes || ''} onChange={(e) => update({ makes: e.target.value })} /></label>
            </>}
            {!isPart && <label className="wide">Description<input value={r.description} onChange={(e) => update({ description: e.target.value })} /></label>}
            {!book && <>
            <label>Source (if adapted)<input placeholder="e.g. Serious Eats" value={r.citation?.name || ''} onChange={(e) => update({ citation: { ...r.citation, name: e.target.value } })} /></label>
            <label>Source link<input type="url" placeholder="https://…" value={r.citation?.url || ''} onChange={(e) => update({ citation: { ...r.citation, url: e.target.value } })} /></label>
            </>}
            {!isPart && <>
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
            </>}
          </section>

          {!isPart && <BookPicker book={book} onChange={setBook} page={page} onPageChange={setPage} required={!!r.scanned} />}

          {guessed && comps.length > 0 && (
            <p className="notice small">
              This page doesn't label its parts, so we guessed them from the wording. Check them, or{' '}
              <button type="button" className="link-button" onClick={unsplit}>keep the recipe in one piece</button>.
            </p>
          )}
          {comps.length === 0 ? (
            <>
              <section className="card">
                <h2>Ingredients</h2>
                <Rows rows={r.ingredients.map((row, i) => [row, i])} setRow={setRow} removeRow={removeRow} fromWeb={draft?.fromWeb} />
                <button type="button" className="button secondary" onClick={() => addRow()}>+ Ingredient</button>
                <p className="tiny muted">Can't find an ingredient? Pick the closest match so nutrition stays accurate.</p>
              </section>
              <section className="card">
                <h2>Method</h2>
                <textarea rows={8} placeholder="One step per line" aria-label="Method" value={stepsText[''] || ''} onChange={(e) => setStepsText({ '': e.target.value })} />
              </section>
            </>
          ) : (
            <>
              <p className="small muted">
                This recipe has {comps.length} components. Each one can be skipped, replaced or saved on its own.
                Can't find an ingredient? Pick the closest match so nutrition stays accurate.
              </p>
              {comps.map((c) => (
                <section key={c.id} className="card component-edit">
                  <div className="component-head">
                    <input value={c.name} onChange={(e) => setComp(c.id, { name: e.target.value })} aria-label="Component name" placeholder="Component name" />
                    <TypeSelect value={c.type} onChange={(type) => setComp(c.id, { type })} />
                  </div>
                  <ComponentTags comp={c} rows={r.ingredients} />
                  {(c.uses || []).length > 0 && <p className="tiny muted">Also uses: {c.uses.map((u) => comps.find((x) => x.id === u)?.name).filter(Boolean).join(', ')}</p>}
                  {c.link && (
                    <div className="notice small">
                      This is a <a href={c.link} target="_blank" rel="noopener noreferrer">separate recipe</a>.{' '}
                      <button type="button" className="button small" disabled={!!loadingPart && !loadingPart.error} onClick={() => importLinked(c)}>{loadingPart?.id === c.id && !loadingPart.error ? 'Reading…' : 'Add its ingredients and steps'}</button>
                    </div>
                  )}
                  {loadingPart?.id === c.id && loadingPart.error && <p className="notice error small" role="alert">{loadingPart.error}</p>}
                  <Rows rows={r.ingredients.map((row, i) => [row, i]).filter(([row]) => row.comp === c.id)} setRow={setRow} removeRow={removeRow} comps={comps} fromWeb={draft?.fromWeb} />
                  <button type="button" className="button secondary small" onClick={() => addRow(c.id)}>+ Ingredient</button>
                  <label className="small component-steps">Steps
                    <textarea rows={Math.max(3, splitSteps(stepsText[c.id]).length + 1)} placeholder="One step per line" value={stepsText[c.id] || ''} onChange={(e) => setStepsText((t) => ({ ...t, [c.id]: e.target.value }))} />
                  </label>
                  {comps.length > 1 && splitSteps(stepsText[c.id]).length > 0 && <MoveStep steps={splitSteps(stepsText[c.id])} comps={comps.filter((x) => x.id !== c.id)} onMove={(i, to) => moveStep(c.id, i, to)} />}
                  <div className="actions small">
                    <button type="button" className="link-button" onClick={() => mergeComp(c.id)}>Merge into {(comps[comps.indexOf(c) - 1] || comps[1])?.name || 'one recipe'}</button>
                    <button type="button" className="link-button" onClick={() => removeComp(c.id)}>Remove component</button>
                  </div>
                </section>
              ))}
            </>
          )}
          <datalist id="ingredient-options">{SORTED.map((x) => <option key={x.id} value={x.name} />)}</datalist>
          {!isPart && (
            <section className="card">
              <h2>Components</h2>
              <p className="small muted">Split the recipe into parts, like a dough, a sauce and toppings, so you can skip or replace each one.</p>
              <div className="actions">
                <button type="button" className="button secondary" onClick={() => addComp({ name: '', type: 'other' })}>+ New component</button>
                {myComponents.length > 0 && (
                  <select value="" aria-label="Add a saved component" onChange={(e) => addSaved(myComponents.find((c) => c.id === e.target.value))}>
                    <option value="" disabled>Add a saved component…</option>
                    {myComponents.map((c) => <option key={c.id} value={c.id}>{c.title} ({c.type})</option>)}
                  </select>
                )}
                {comps.length > 0 && <button type="button" className="link-button small" onClick={unsplit}>Merge everything into one recipe</button>}
              </div>
            </section>
          )}
          <div className="actions">
            <button type="submit" className="button">{isPart ? 'Save component' : 'Save recipe'}</button>
            <Link to={isPart ? '/my-recipes/components' : existing ? `/recipe/${existing.id}` : '/my-recipes'} className="button secondary">Cancel</Link>
          </div>
        </div>
        <div>
          <section className="card">
            <h3>Diet tags</h3>
            <DietTags tags={preview.tags} open={placeholders(comps, r.ingredients)} />
          </section>
          <NutritionPanel nutrition={preview.perServing} title="Nutrition per serving" compact />
        </div>
      </div>
    </form>
  )
}

function TypeSelect({ value, onChange }) {
  return (
    <select value={value || 'other'} onChange={(e) => onChange(e.target.value)} aria-label="Component type">
      {COMPONENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
    </select>
  )
}

// rows: [[ingredient, index in the whole recipe], …]
function Rows({ rows, setRow, removeRow, comps, fromWeb }) {
  return (
    <div className="ing-rows">
      {rows.map(([row, i]) => (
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
          <div className="tiny muted ing-row-foot">
            {row.original && <span>{fromWeb ? 'On the page' : 'Printed'}: {row.original}</span>}
            {comps?.length > 1 && (
              <label>Part of <select value={row.comp} onChange={(e) => setRow(i, { comp: e.target.value })}>{comps.map((c) => <option key={c.id} value={c.id}>{c.name || 'Unnamed'}</option>)}</select></label>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function MoveStep({ steps, comps, onMove }) {
  const [index, setIndex] = useState(0)
  const at = Math.min(index, steps.length - 1)
  return (
    <div className="tiny muted ing-row-foot">
      <label>Move step <select value={at} onChange={(e) => setIndex(Number(e.target.value))}>{steps.map((_, i) => <option key={i} value={i}>{i + 1}</option>)}</select></label>
      <label>to <select value="" onChange={(e) => onMove(at, e.target.value)}><option value="" disabled>choose…</option>{comps.map((c) => <option key={c.id} value={c.id}>{c.name || 'Unnamed'}</option>)}</select></label>
    </div>
  )
}
