import { useMemo } from 'react'
import { DIETS, DIET_BY_ID } from '../lib/diets.js'
import { useData } from '../state/DataContext.jsx'
import { useSessionState } from '../lib/useSessionState.js'

// Returns the diet filter state. `selected` starts from the user's saved diet
// preferences; `required` also includes the diets of friends toggled on.
// eslint-disable-next-line react-refresh/only-export-components
export function useDietFilter() {
  const { diets, friends, activeFriends } = useData()
  const [override, setOverride] = useSessionState('ff:dietFilter', null)
  const selected = override ?? diets
  const required = useMemo(() => {
    const set = new Set(selected)
    for (const f of friends) if (activeFriends.includes(f.uid)) for (const d of f.diets || []) set.add(d)
    return [...set]
  }, [selected, friends, activeFriends])
  return { selected, setSelected: setOverride, required, reset: () => setOverride(null) }
}

export default function DietFilter({ filter }) {
  const { friends, activeFriends, toggleActiveFriend, user, diets } = useData()
  const { selected, setSelected, required, reset } = filter
  const toggle = (id) => setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  const fromFriends = required.filter((d) => !selected.includes(d))
  const differsFromProfile = selected.length !== diets.length || selected.some((d) => !diets.includes(d))
  return (
    <div className="diet-filter">
      <div className="chip-row">
        <span className="chip-label">Diets</span>
        {DIETS.map((d) => (
          <button key={d.id} type="button" title={d.desc}
            className={`chip ${selected.includes(d.id) ? 'chip-on' : ''} ${fromFriends.includes(d.id) ? 'chip-friend' : ''}`}
            onClick={() => toggle(d.id)}>
            {d.label}
          </button>
        ))}
        {differsFromProfile && <button type="button" className="link-button" onClick={reset}>Reset to my preferences</button>}
      </div>
      {user && friends.length > 0 && (
        <div className="chip-row">
          <span className="chip-label">Cooking for</span>
          {friends.map((f) => (
            <button key={f.uid} type="button" className={`chip ${activeFriends.includes(f.uid) ? 'chip-on' : ''}`}
              title={(f.diets || []).map((d) => DIET_BY_ID[d]?.label).join(', ') || 'No diet preferences'}
              onClick={() => toggleActiveFriend(f.uid)}>
              {f.displayName}
            </button>
          ))}
        </div>
      )}
      {fromFriends.length > 0 && (
        <p className="muted small">Also matching friends' diets: {fromFriends.map((d) => DIET_BY_ID[d]?.label).join(', ')}</p>
      )}
    </div>
  )
}
