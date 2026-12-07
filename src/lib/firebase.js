import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, onAuthStateChanged } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { firebaseConfig, firebaseEnabled } from '../firebaseConfig.js'

export const app = firebaseEnabled ? initializeApp(firebaseConfig) : null
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null

export function signIn() {
  if (!auth) return Promise.reject(new Error('Sign-in is not configured yet.'))
  return signInWithPopup(auth, new GoogleAuthProvider())
}

export function signOut() {
  return auth ? fbSignOut(auth) : Promise.resolve()
}

export function onAuth(cb) {
  if (!auth) {
    cb(null)
    return () => {}
  }
  return onAuthStateChanged(auth, cb)
}
