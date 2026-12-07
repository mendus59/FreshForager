import { useState } from 'react'
import { DIETS } from '../lib/diets.js'
import { UNIT_SYSTEMS } from '../lib/units.js'
import { useData } from '../state/DataContext.jsx'
import SignInPrompt from '../components/SignInPrompt.jsx'

export default function Settings() {
  const { user, diets, setDiets, displayName, setDisplayName, signOut, unitSystem, setUnitSystem } = useData()
  const [name, setName] = useState(displayName)
  const [nameSaved, setNameSaved] = useState(false)
  const toggle = (id) => setDiets(diets.includes(id) ? diets.filter((d) => d !== id) : [...diets, id])
  return (
    <div className="settings">
      <h1>Settings</h1>
      {!user && <SignInPrompt reason="Your settings are saved on this device. Sign in with Google to sync them, save recipes across devices and add friends." />}
      <section className="card">
        <h2>Diet preferences</h2>
        <p className="small muted">Recipe suggestions are filtered to match these by default.</p>
        <div className="diet-options">
          {DIETS.map((d) => (
            <label key={d.id} className="check diet-option">
              <input type="checkbox" checked={diets.includes(d.id)} onChange={() => toggle(d.id)} />
              <span><strong>{d.label}</strong><br /><span className="tiny muted">{d.desc}</span></span>
            </label>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Units</h2>
        <p className="small muted">How ingredient amounts show in recipes and grocery lists. Weights become cups using each ingredient's own density.</p>
        <div className="diet-options" role="radiogroup" aria-label="Units">
          {UNIT_SYSTEMS.map((u) => (
            <label key={u.id} className="check diet-option">
              <input type="radio" name="units" value={u.id} checked={unitSystem === u.id} onChange={() => setUnitSystem(u.id)} />
              <span><strong>{u.label}</strong><br /><span className="tiny muted">{u.desc}</span></span>
            </label>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Profile</h2>
        <form className="inline-form" onSubmit={(e) => { e.preventDefault(); setDisplayName(name.trim()); setNameSaved(true) }}>
          <label>Display name <input value={name} onChange={(e) => { setName(e.target.value); setNameSaved(false) }} /></label>
          <button type="submit" className="button">Save</button>
          {nameSaved && <span className="small">Saved</span>}
        </form>
        {user && (
          <p className="small">Signed in as {user.email}. <button type="button" className="link-button" onClick={signOut}>Sign out</button></p>
        )}
      </section>
    </div>
  )
}
