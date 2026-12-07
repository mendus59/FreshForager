// Firebase web config. These values are not secret (they identify the project to
// the browser); access is controlled by Firestore security rules (firestore.rules).
// Values can also come from VITE_FIREBASE_* environment variables at build time.
const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyBHJfm5OotdD8x8buyr0N9BOaSCaYIA5HM',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'freshforager-96dbc.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'freshforager-96dbc',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'freshforager-96dbc.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '975674835361',
  appId: env.VITE_FIREBASE_APP_ID || '1:975674835361:web:2d2e393869c95373dd0be0',
}

export const firebaseEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
