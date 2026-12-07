import { useData } from '../state/DataContext.jsx'

export default function SignInPrompt({ reason }) {
  const { firebaseEnabled, signIn } = useData()
  return (
    <div className="card notice">
      <p>{reason}</p>
      {firebaseEnabled
        ? <button type="button" className="button" onClick={signIn}>Sign in with Google</button>
        : <p className="small muted">Sign-in isn't configured on this site yet.</p>}
    </div>
  )
}
