// Minimal GitHub REST client for the Admin page. The token is a fine-grained personal access
// token kept only in this browser's localStorage; it never leaves the device except in calls
// to api.github.com.
export const REPO = import.meta.env.VITE_GITHUB_REPO || 'mendus59/FreshForager'
export const WORKFLOW = 'ingest-recipes.yml'
const TOKEN_KEY = 'freshforager:admin-token'

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export async function gh(path, { method = 'GET', body, raw = false, token = getToken() } = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`
    try {
      msg = (await res.json()).message || msg
    } catch { /* not JSON */ }
    throw new Error(`GitHub: ${msg}`)
  }
  if (res.status === 204) return null
  return raw ? res.text() : res.json()
}

// Checks that the token belongs to the repository's owner. Returns the owner's login.
export async function verifyOwner(token) {
  const [user, repo] = await Promise.all([gh('/user', { token }), gh(`/repos/${REPO}`, { token })])
  if (user.login.toLowerCase() !== repo.owner.login.toLowerCase()) {
    throw new Error(`This token belongs to ${user.login}; only the owner of ${REPO} can use the admin tools.`)
  }
  return user.login
}

const b64encode = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)))

export async function readFile(path) {
  const meta = await gh(`/repos/${REPO}/contents/${path}`)
  const bytes = Uint8Array.from(atob(meta.content.replace(/\n/g, '')), (c) => c.charCodeAt(0))
  return { text: new TextDecoder().decode(bytes), sha: meta.sha }
}

export async function writeFile(path, text, sha, message) {
  return gh(`/repos/${REPO}/contents/${path}`, { method: 'PUT', body: { message, content: b64encode(text), sha } })
}
