import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DIET_BY_ID } from '../lib/diets.js'
import { useData } from '../state/DataContext.jsx'
import SignInPrompt from '../components/SignInPrompt.jsx'

export default function Friends() {
  const { user, friendCode, friends, addFriend, removeFriend, activeFriends, toggleActiveFriend } = useData()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  if (!user) return <div><h1>Friends</h1><SignInPrompt reason="Sign in with Google to add friends, see their diets, and find recipes you can all eat." /></div>

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      const name = await addFriend(code)
      setMsg({ ok: true, text: `Added ${name}.` })
      setCode('')
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="friends">
      <h1>Friends</h1>
      <section className="card">
        <h2>Your friend code</h2>
        <p className="friend-code">{friendCode || '…'}</p>
        <p className="small muted">Share this code so friends can add you. They will see your name, your diet preferences and any recipes you choose to share.</p>
      </section>
      <section className="card">
        <h2>Add a friend</h2>
        <form className="inline-form" onSubmit={submit}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Friend code, e.g. K7Q2MX" maxLength={6} required />
          <button className="button" type="submit" disabled={busy}>Add</button>
        </form>
        {msg && <p className={`small ${msg.ok ? '' : 'error-text'}`}>{msg.text}</p>}
      </section>
      <section>
        <h2>Your friends</h2>
        {friends.length === 0 && <p className="muted">No friends yet.</p>}
        <ul className="friend-list">
          {friends.map((f) => (
            <li key={f.uid} className="card">
              {f.photoURL && <img src={f.photoURL} alt="" className="avatar" referrerPolicy="no-referrer" />}
              <div className="grow">
                <strong>{f.displayName}</strong>
                <div className="tags">
                  {(f.diets || []).length === 0 && <span className="tiny muted">No diet preferences</span>}
                  {(f.diets || []).map((d) => <span key={d} className="tag">{DIET_BY_ID[d]?.label || d}</span>)}
                </div>
              </div>
              <label className="check small"><input type="checkbox" checked={activeFriends.includes(f.uid)} onChange={() => toggleActiveFriend(f.uid)} /> Cooking for them</label>
              <button type="button" className="link-button small" onClick={() => removeFriend(f.uid)}>Remove</button>
            </li>
          ))}
        </ul>
        {activeFriends.length > 0 && <p><Link to="/recipes">Find recipes that suit everyone →</Link></p>}
      </section>
    </div>
  )
}
