import { useEffect, useState } from 'react'
import { useData } from '../state/DataContext.jsx'

// The Admin page shows only for the site owner's Google account. The address is kept as a
// SHA-256 hash so it isn't published in the repository or the built site. Set
// VITE_ADMIN_EMAIL_SHA256 to change it. The importer itself is still protected by the
// owner's GitHub token: this check only hides the page from everyone else.
export const ADMIN_EMAIL_SHA256 = (import.meta.env.VITE_ADMIN_EMAIL_SHA256
  || '7d0e68268fef0c4687415400e447ea1b61008b10c154b07c5bc97d10d49311b6').toLowerCase()

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function isAdminEmail(email) {
  if (!email || !globalThis.crypto?.subtle) return false
  return (await sha256Hex(email.trim().toLowerCase())) === ADMIN_EMAIL_SHA256
}

// null while checking, then true or false.
export function useIsAdmin() {
  const { user, authLoading } = useData()
  const email = user?.emailVerified !== false ? user?.email : null
  const [result, setResult] = useState({ email: undefined, ok: false })
  useEffect(() => {
    let live = true
    isAdminEmail(email).then((ok) => { if (live) setResult({ email, ok }) })
    return () => { live = false }
  }, [email])
  if (authLoading || result.email !== email) return null
  return result.ok
}
