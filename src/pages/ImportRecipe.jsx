import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { parseRecipeText } from '../lib/recipeText.js'
import { fetchRecipe, parseRecipePage, recipeUrl, samePage } from '../lib/webRecipe.js'
import { useData } from '../state/DataContext.jsx'

export default function ImportRecipe() {
  const { allRecipes, user } = useData()
  const navigate = useNavigate()
  const [address, setAddress] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [text, setText] = useState('')
  const abortRef = useRef(null)
  useEffect(() => () => abortRef.current?.abort(), [])

  const url = recipeUrl(address)
  const page = url && samePage(url)
  const existing = page ? allRecipes.find((r) => r.citation?.url && samePage(r.citation.url) === page) : null

  const review = (draft) => navigate('/my-recipes/new', { state: { draft: { ...draft, fromWeb: true } } })

  const read = async (e) => {
    e.preventDefault()
    setError(null)
    if (!url) {
      setError('Enter the full address of the recipe page, like https://example.com/recipe.')
      return
    }
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setBusy(true)
    try {
      const draft = await fetchRecipe(url, { signal: ctrl.signal })
      if (!ctrl.signal.aborted) review(draft)
    } catch (err) {
      if (ctrl.signal.aborted) return
      setError(err.code === 'no-recipe'
        ? "We read that page but couldn't find a recipe on it. Check that the link goes to one recipe, or paste the recipe's text below."
        : "We couldn't read that page. The site may block it, or need a sign-in. You can paste the recipe's text below instead.")
      setPasteOpen(true)
    } finally {
      if (!ctrl.signal.aborted) setBusy(false)
    }
  }

  const readPasted = () => {
    setError(null)
    const fromPage = /<script|<html/i.test(text) ? parseRecipePage(text, url || 'https://unknown.invalid/') : null
    const draft = fromPage || parseRecipeText(text)
    if (!draft.ingredients.length) {
      setError("We couldn't find any ingredients in that text. Include the ingredient list, with one ingredient on each line.")
      return
    }
    review({ ...draft, citation: url ? { name: fromPage?.citation.name || new URL(url).hostname.replace(/^www\./, ''), url } : null })
  }

  return (
    <div className="scan-page">
      <Link to="/my-recipes" className="small">← My recipes</Link>
      <h1>Add a recipe from a website</h1>
      <p className="muted">
        Paste a link to a recipe and FreshForager reads its ingredients and steps, then lets you check everything before
        it's saved{user ? ' to your account' : ' on this device'}. The recipe keeps a link to where it came from.
      </p>
      {!user && <p className="notice small">You're not signed in, so recipes you add are stored on this device only.</p>}

      <form className="card" onSubmit={read} noValidate>
        <label htmlFor="recipe-url">Recipe link</label>
        <div className="import-row">
          <input id="recipe-url" type="url" inputMode="url" autoComplete="off" placeholder="https://…" value={address} disabled={busy} onChange={(e) => { setAddress(e.target.value); setError(null) }} />
          <button type="submit" className="button" disabled={busy || !address.trim()}>{busy ? 'Reading…' : 'Get recipe'}</button>
        </div>
        {busy && <p className="small muted" role="status">Reading the page. This can take up to a minute.</p>}
        {existing && !busy && (
          <p className="notice small">
            You can already find this one in FreshForager: <Link to={`/recipe/${existing.id}`}>{existing.title}</Link>. You can still add your own copy.
          </p>
        )}
        {error && <p className="notice error small" role="alert">{error}</p>}
        <p className="tiny muted">
          Most sites don't let other sites read their pages directly, so the link (but nothing from your account) may be sent to a
          public page reader, Jina Reader or AllOrigins, to fetch it.
        </p>
      </form>

      <details className="card" open={pasteOpen} onToggle={(e) => setPasteOpen(e.currentTarget.open)}>
        <summary>Paste the recipe's text instead</summary>
        <p className="small muted">Copy the title, ingredients and steps from the page and paste them here. If you filled in the link above, it's kept as the source.</p>
        <textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} aria-label="Recipe text" />
        <div className="actions">
          <button type="button" className="button" disabled={!text.trim() || busy} onClick={readPasted}>Review recipe →</button>
        </div>
      </details>
    </div>
  )
}
