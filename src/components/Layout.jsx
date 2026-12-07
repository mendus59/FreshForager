import { NavLink, Outlet } from 'react-router-dom'
import { useData } from '../state/DataContext.jsx'
import { useIsAdmin } from '../lib/admin.js'

const NAV = [
  ['/', 'Explore'],
  ['/recipes', 'Recipes'],
  ['/chef-recipes', 'Chef recipes'],
  ['/planner', 'Meal plan'],
  ['/grocery', 'Groceries'],
  ['/my-recipes', 'My recipes'],
  ['/friends', 'Friends'],
]

export default function Layout() {
  const { user, firebaseEnabled, signIn, authLoading, error, clearError } = useData()
  const isAdmin = useIsAdmin()
  return (
    <div className="app">
      <header className="site-header">
        <NavLink to="/" className="brand"><span className="brand-mark" aria-hidden="true">🌿</span> FreshForager</NavLink>
        <nav>
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="account">
          {authLoading ? null : user ? (
            <NavLink to="/settings" className="account-link" title="Settings">
              {user.photoURL ? <img src={user.photoURL} alt="" className="avatar small-avatar" referrerPolicy="no-referrer" /> : null}
              <span>{user.displayName?.split(' ')[0] || 'Settings'}</span>
            </NavLink>
          ) : (
            <>
              <NavLink to="/settings">Settings</NavLink>
              {firebaseEnabled && <button type="button" className="button small" onClick={signIn}>Sign in</button>}
            </>
          )}
        </div>
      </header>
      {error && (
        <div className="notice error app-error">
          {error} <button type="button" className="link-button" onClick={clearError}>Dismiss</button>
        </div>
      )}
      <main>
        <Outlet />
      </main>
      <footer className="site-footer tiny muted">
        PNW ingredients use Washington, Oregon and coastal BC seasons; others use typical US seasons. Nutrition values are estimates. Forage responsibly: only eat what you can positively identify.
      </footer>
    </div>
  )
}
