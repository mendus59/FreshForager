import { useCallback, useEffect, useState } from 'react'
import { REPO, WORKFLOW, getToken, gh, readFile, setToken, verifyOwner, writeFile } from '../lib/github.js'
import { useIsAdmin } from '../lib/admin.js'

const CONFIG_PATH = 'scripts/ingest/config.json'
const NUMBER_FIELDS = [
  ['perRun', 'Recipes to add per daily run', 1],
  ['maxFetchesPerRun', 'Most pages to fetch per run', 1],
  ['minRating', 'Minimum average rating (out of 5)', 0.1],
  ['minRatingCount', 'Minimum number of ratings', 1],
  ['delaySeconds', 'Seconds between requests to one site', 0.5],
  ['maxMinutesPerRun', 'Most minutes to spend fetching per run', 5],
]

// Owner-only controls for the daily recipe importer (.github/workflows/ingest-recipes.yml).
// The page shows only when the owner's Google account is signed in (lib/admin.js), and every
// action needs a GitHub token that belongs to the repository owner, so nobody else can start
// runs or change settings even if they open this page.
export default function Admin() {
  const isAdmin = useIsAdmin()
  if (isAdmin === null) return <p className="muted">Checking access…</p>
  if (!isAdmin) return <p>Page not found.</p>
  return <AdminGate />
}

function AdminGate() {
  const [token, setTok] = useState(getToken())
  const [login, setLogin] = useState(null)
  const [error, setError] = useState(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!token) return
    verifyOwner(token).then(setLogin).catch((e) => { setError(e.message); setLogin(null) })
  }, [token])

  const save = async () => {
    setError(null)
    try {
      await verifyOwner(draft.trim())
      setToken(draft.trim())
      setTok(draft.trim())
      setDraft('')
    } catch (e) {
      setError(e.message)
    }
  }
  const forget = () => { setToken(''); setTok(''); setLogin(null) }

  if (!token || (!login && error)) {
    return (
      <div className="narrow">
        <h1>Admin</h1>
        <p>
          The recipe importer runs on GitHub. To control it from here, paste a fine-grained GitHub token for{' '}
          <strong>{REPO}</strong> with <em>Actions: read and write</em> and <em>Contents: read and write</em>.
          It is checked against the repository owner and stored only in this browser.
        </p>
        <p className="small">
          <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Create a token on GitHub</a>
        </p>
        {error && <div className="notice error">{error}</div>}
        <div className="toolbar">
          <input type="password" placeholder="github_pat_…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="GitHub token" />
          <button type="button" className="button" onClick={save} disabled={!draft.trim()}>Save token</button>
        </div>
      </div>
    )
  }
  if (!login) return <p className="muted">Checking access…</p>
  return <AdminPanel login={login} onForget={forget} />
}

function AdminPanel({ login, onForget }) {
  const [wf, setWf] = useState(null)
  const [runs, setRuns] = useState([])
  const [report, setReport] = useState(null)
  const [needed, setNeeded] = useState(null)
  const [copied, setCopied] = useState(false)
  const [newSite, setNewSite] = useState({ name: '', url: '', sitemap: false, inline: true })
  const [history, setHistory] = useState([])
  const [config, setConfig] = useState(null)
  const [configSha, setConfigSha] = useState(null)
  const [count, setCount] = useState(150)
  const [dryRun, setDryRun] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    setError(null)
    try {
      const [w, r] = await Promise.all([
        gh(`/repos/${REPO}/actions/workflows/${WORKFLOW}`),
        gh(`/repos/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=10`),
      ])
      setWf(w)
      setRuns(r.workflow_runs || [])
      const cfg = await readFile(CONFIG_PATH)
      setConfig(JSON.parse(cfg.text))
      setConfigSha(cfg.sha)
      setReport(await gh(`/repos/${REPO}/contents/scripts/ingest/reports/latest.json`, { raw: true }).then(JSON.parse).catch(() => null))
      setNeeded(await gh(`/repos/${REPO}/contents/scripts/ingest/reports/ingredients-needed.json`, { raw: true }).then(JSON.parse).catch(() => null))
      const hist = await gh(`/repos/${REPO}/contents/scripts/ingest/reports/history.jsonl`, { raw: true }).catch(() => '')
      setHistory(hist.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).reverse().slice(0, 14))
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const act = async (fn, done) => {
    setBusy(true)
    setMsg(null)
    setError(null)
    try {
      await fn()
      setMsg(done)
      setTimeout(refresh, 2500)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const startRun = () => act(
    () => gh(`/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, { method: 'POST', body: { ref: 'main', inputs: { count: String(count), dry_run: String(dryRun) } } }),
    `Run started for ${count} recipes${dryRun ? ' (dry run)' : ''}. It shows below within a minute.`,
  )
  const toggleSchedule = () => act(
    () => gh(`/repos/${REPO}/actions/workflows/${WORKFLOW}/${wf.state === 'active' ? 'disable' : 'enable'}`, { method: 'PUT' }),
    wf.state === 'active' ? 'Daily runs paused.' : 'Daily runs resumed.',
  )
  const saveConfig = () => act(async () => {
    const res = await writeFile(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n', configSha, 'Update recipe importer settings from the Admin page')
    setConfigSha(res.content.sha)
  }, 'Settings saved. The next run uses them.')

  const addSite = () => {
    setError(null)
    let url
    try {
      url = new URL(newSite.url.trim())
    } catch {
      setError('Enter the full address of the page that lists the recipes, starting with https://')
      return
    }
    const key = url.hostname.replace(/^www\./, '').split('.').slice(0, -1).join('-').replace(/[^a-z0-9-]/gi, '').toLowerCase()
    if (config.sites.some((s) => s.key === key)) {
      setError(`${url.hostname} is already in the list.`)
      return
    }
    const site = { key, name: newSite.name.trim() || url.hostname, enabled: true, mode: 'link', start: [url.href], sitemap: newSite.sitemap, inline: newSite.inline }
    setConfig({ ...config, sites: [...config.sites, site] })
    setNewSite({ name: '', url: '', sitemap: false, inline: true })
  }
  const removeSite = (i) => setConfig({ ...config, sites: config.sites.filter((_, j) => j !== i) })
  const neededText = () => [
    'FreshForager importer: ingredients to add (from reports/ingredients-needed.json)',
    ...(needed?.unmatched || []).map((e) => `- unmatched: ${e.name} (${e.recipes} recipe${e.recipes === 1 ? '' : 's'}, e.g. ${e.examples[0]})`),
    ...(needed?.noSeason || []).map((e) => `- no season: ${e.id} (${e.name}; USDA "${e.usda}")`),
  ].join('\n')
  const copyNeeded = async () => {
    await navigator.clipboard.writeText(neededText())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const setField = (k, v) => setConfig({ ...config, [k]: v })
  const setSite = (i, patch) => setConfig({ ...config, sites: config.sites.map((s, j) => (j === i ? { ...s, ...patch } : s)) })

  return (
    <div>
      <div className="section-head">
        <h1>Admin</h1>
        <span className="small muted">Signed in to GitHub as {login} · <button type="button" className="link-button" onClick={onForget}>Forget token</button></span>
      </div>
      {error && <div className="notice error">{error}</div>}
      {msg && <div className="notice">{msg}</div>}

      <section className="card">
        <h2>Recipe importer</h2>
        <p className="small">
          Finds top-rated recipes on the sites below once a day, adds them to the Recipes tab with a link to the source,
          and adds any new ingredients with USDA nutrition. {wf && <>Daily schedule: <strong>{wf.state === 'active' ? 'on' : 'paused'}</strong>.</>}
        </p>
        <div className="toolbar">
          <label className="small">Recipes this run <input type="number" min="1" max="3000" value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} style={{ width: '6em' }} /></label>
          <label className="check small"><input type="checkbox" checked={dryRun} onChange={(e) => setDryRun(e.target.checked)} /> Dry run (report only)</label>
          <button type="button" className="button" onClick={startRun} disabled={busy}>Run now</button>
          {wf && <button type="button" className="button secondary" onClick={toggleSchedule} disabled={busy}>{wf.state === 'active' ? 'Pause daily runs' : 'Resume daily runs'}</button>}
          <button type="button" className="link-button small" onClick={refresh}>Refresh</button>
        </div>
      </section>

      <section className="card">
        <h2>Recent runs</h2>
        {runs.length === 0 ? <p className="small muted">No runs yet.</p> : (
          <table className="admin-table small">
            <thead><tr><th>Started</th><th>Trigger</th><th>Status</th><th /></tr></thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                  <td>{r.event === 'schedule' ? 'daily' : 'manual'}</td>
                  <td>{r.status === 'completed' ? r.conclusion : r.status}</td>
                  <td><a href={r.html_url} target="_blank" rel="noopener noreferrer">log</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {report && (
        <section className="card">
          <h2>Last run</h2>
          <p className="small">
            {new Date(report.finishedAt).toLocaleString()}: added <strong>{report.added}</strong> of {report.target} wanted from {report.fetched} pages
            in {report.minutes} min. <strong>{report.totalImported.toLocaleString()}</strong> imported recipes in total.
            {report.dryRun && ' (dry run)'}
          </p>
          <div className="admin-grid small">
            <div>
              <h3>Outcomes</h3>
              <ul>{Object.entries(report.outcomes).map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
            </div>
            <div>
              <h3>By site</h3>
              <ul>{Object.entries(report.sites).map(([k, v]) => <li key={k}>{k}: {v.accepted || 0} added of {v.tried} tried</li>)}</ul>
            </div>
            <div>
              <h3>Ingredients it could not match</h3>
              {report.topUnmapped.length ? <ul>{report.topUnmapped.slice(0, 15).map(([k, v]) => <li key={k}>{k} ({v})</li>)}</ul> : <p className="muted">None.</p>}
              {report.newIngredients.length > 0 && <p>New ingredients: {report.newIngredients.join(', ')}</p>}
            </div>
          </div>
        </section>
      )}

      {needed && (needed.unmatched.length > 0 || needed.noSeason.length > 0) && (
        <section className="card">
          <div className="section-head">
            <h2>Ingredients to add</h2>
            <button type="button" className="button small" onClick={copyNeeded}>{copied ? 'Copied' : 'Copy list'}</button>
          </div>
          <p className="small">
            The importer couldn't match these to the catalog or USDA data, or couldn't tell their season. Paste the list to
            Claude to have them added. Recipes skipped because of them are tried again automatically once they match.
            Updated {new Date(needed.updatedAt).toLocaleString()}.
          </p>
          {needed.noSeason.length > 0 && (
            <>
              <h3>No season</h3>
              <ul className="small">{needed.noSeason.map((e) => <li key={e.id}>{e.name} <span className="muted">({e.usda})</span></li>)}</ul>
            </>
          )}
          {needed.unmatched.length > 0 && (
            <>
              <h3>Not matched ({needed.unmatched.length})</h3>
              <table className="admin-table small">
                <thead><tr><th>Name in recipe</th><th>Recipes</th><th>Example</th></tr></thead>
                <tbody>
                  {needed.unmatched.slice(0, 200).map((e) => (
                    <tr key={e.name}><td>{e.name}</td><td>{e.recipes}</td><td><a href={e.examples[0]} target="_blank" rel="noopener noreferrer">recipe</a></td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>
      )}

      {history.length > 1 && (
        <section className="card">
          <h2>History</h2>
          <table className="admin-table small">
            <thead><tr><th>Finished</th><th>Added</th><th>Pages</th><th>Minutes</th><th>Total</th></tr></thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.finishedAt}><td>{new Date(h.finishedAt).toLocaleDateString()}</td><td>{h.added}</td><td>{h.fetched}</td><td>{h.minutes}</td><td>{h.totalImported.toLocaleString()}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {config && (
        <section className="card">
          <h2>Settings</h2>
          <div className="admin-grid small">
            {NUMBER_FIELDS.map(([k, label, step]) => (
              <label key={k}>{label}<input type="number" step={step} value={config[k] ?? ''} onChange={(e) => setField(k, Number(e.target.value))} /></label>
            ))}
          </div>
          <label className="check small"><input type="checkbox" checked={config.requireSteps !== false} onChange={(e) => setField('requireSteps', e.target.checked)} /> Only recipes with written steps</label>
          <label className="check small"><input type="checkbox" checked={config.autoAddIngredients !== false} onChange={(e) => setField('autoAddIngredients', e.target.checked)} /> Add new ingredients from USDA automatically</label>
          <h3>Rated recipe sites</h3>
          <p className="tiny muted">Recipes are kept only with the rating above, and their steps are copied.</p>
          <ul className="plain">
            {config.sites.map((s, i) => s.mode !== 'link' && (
              <li key={s.key}>
                <label className="check small"><input type="checkbox" checked={s.enabled !== false} onChange={(e) => setSite(i, { enabled: e.target.checked })} /> {s.name}</label>
                {report?.sites?.[s.key] && <span className="tiny muted"> · last run: {report.sites[s.key].accepted || 0} added of {report.sites[s.key].tried} tried</span>}
              </li>
            ))}
          </ul>
          <h3>Your recipe sources</h3>
          <p className="tiny muted">
            Every recipe found on these sites is added, whatever its rating, with its ingredients and a link to the source
            for the method. Each run checks them for new recipes.
          </p>
          <ul className="plain">
            {config.sites.map((s, i) => s.mode === 'link' && (
              <li key={s.key}>
                <label className="check small"><input type="checkbox" checked={s.enabled !== false} onChange={(e) => setSite(i, { enabled: e.target.checked })} /> {s.name}</label>
                <span className="tiny muted"> · <a href={s.start[0]} target="_blank" rel="noopener noreferrer">{s.start[0]}</a></span>
                <label className="check tiny"><input type="checkbox" checked={!!s.sitemap} onChange={(e) => setSite(i, { sitemap: e.target.checked })} /> whole site</label>
                <label className="check tiny"><input type="checkbox" checked={s.inline !== false} onChange={(e) => setSite(i, { inline: e.target.checked })} /> blog-style recipes</label>
                {report?.sites?.[s.key] && <span className="tiny muted"> · last run: {report.sites[s.key].accepted || 0} added of {report.sites[s.key].tried} tried</span>}
                {' '}<button type="button" className="link-button tiny" onClick={() => removeSite(i)}>Remove</button>
              </li>
            ))}
          </ul>
          <div className="toolbar">
            <input placeholder="Site name" value={newSite.name} onChange={(e) => setNewSite({ ...newSite, name: e.target.value })} aria-label="Site name" />
            <input placeholder="https://example.com/recipes/" value={newSite.url} onChange={(e) => setNewSite({ ...newSite, url: e.target.value })} aria-label="Recipe index page" style={{ minWidth: '18em' }} />
            <label className="check small"><input type="checkbox" checked={newSite.sitemap} onChange={(e) => setNewSite({ ...newSite, sitemap: e.target.checked })} /> Search the whole site</label>
            <button type="button" className="button secondary" onClick={addSite} disabled={!newSite.url.trim()}>Add source</button>
          </div>
          <p className="tiny muted">
            "Whole site" also reads the site's sitemap, for sites whose recipes aren't all on one index page.
            "Blog-style recipes" reads recipes written into a post without a recipe card. Save settings to keep changes.
          </p>
          <button type="button" className="button" onClick={saveConfig} disabled={busy}>Save settings</button>
        </section>
      )}
    </div>
  )
}
