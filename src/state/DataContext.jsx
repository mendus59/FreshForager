import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, query,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore'
import { db, onAuth, signIn, signOut } from '../lib/firebase.js'
import { firebaseEnabled } from '../firebaseConfig.js'
import { SEED_RECIPES, loadImportedRecipes } from '../data/recipes.js'
import { friendCode as makeFriendCode, newId } from '../lib/id.js'

const LOCAL_KEY = 'freshforager:v1'
const EMPTY_LOCAL = { diets: [], units: 'recipe', displayName: '', saved: [], myRecipes: [], plans: {}, grocery: {} }

function loadLocal() {
  try {
    return { ...EMPTY_LOCAL, ...JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') }
  } catch {
    return { ...EMPTY_LOCAL }
  }
}

const DataContext = createContext(null)

// Firestore rejects undefined values; strip them.
function clean(obj) {
  return JSON.parse(JSON.stringify(obj))
}

export function DataProvider({ children }) {
  const [authUser, setAuthUser] = useState(firebaseEnabled ? undefined : null)
  const [local, setLocal] = useState(loadLocal)
  const [userDoc, setUserDoc] = useState(null)
  const [profile, setProfile] = useState(null)
  const [cloudRecipes, setCloudRecipes] = useState([])
  const [cloudPlans, setCloudPlans] = useState({})
  const [friends, setFriends] = useState([])
  const [friendRecipes, setFriendRecipes] = useState([])
  const [activeFriends, setActiveFriends] = useState([])
  const [error, setError] = useState(null)
  const [importedRecipes, setImportedRecipes] = useState(null)

  useEffect(() => {
    let live = true
    loadImportedRecipes().then((list) => live && setImportedRecipes(list)).catch(() => live && setImportedRecipes([]))
    return () => { live = false }
  }, [])

  useEffect(() => onAuth((u) => setAuthUser(u)), [])

  useEffect(() => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(local))
  }, [local])

  const uid = authUser?.uid

  // First sign-in: create the user's documents, carrying over anything saved locally.
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    ;(async () => {
      const userRef = doc(db, 'users', uid)
      const snap = await getDoc(userRef)
      if (cancelled || snap.exists()) return
      const l = loadLocal()
      const batch = writeBatch(db)
      batch.set(userRef, { saved: l.saved, friends: [], grocery: l.grocery, units: l.units || 'recipe', createdAt: serverTimestamp() })
      batch.set(doc(db, 'profiles', uid), {
        displayName: l.displayName || authUser.displayName || 'Forager',
        photoURL: authUser.photoURL || '',
        diets: l.diets,
        friendCode: makeFriendCode(),
      })
      for (const r of l.myRecipes) batch.set(doc(db, 'recipes', r.id), clean({ ...r, ownerUid: uid }))
      for (const [week, plan] of Object.entries(l.plans)) batch.set(doc(db, 'users', uid, 'plans', week), clean(plan))
      await batch.commit()
    })().catch((e) => setError(e.message))
    return () => {
      cancelled = true
    }
  }, [uid, authUser])

  useEffect(() => {
    if (!uid) {
      setUserDoc(null)
      setProfile(null)
      setCloudRecipes([])
      setCloudPlans({})
      return
    }
    const onErr = (e) => setError(e.message)
    const unsubs = [
      onSnapshot(doc(db, 'users', uid), (s) => setUserDoc(s.exists() ? s.data() : null), onErr),
      onSnapshot(doc(db, 'profiles', uid), (s) => setProfile(s.exists() ? s.data() : null), onErr),
      onSnapshot(query(collection(db, 'recipes'), where('ownerUid', '==', uid)), (s) =>
        setCloudRecipes(s.docs.map((d) => ({ ...d.data(), id: d.id }))), onErr),
      onSnapshot(collection(db, 'users', uid, 'plans'), (s) =>
        setCloudPlans(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), onErr),
    ]
    return () => unsubs.forEach((u) => u())
  }, [uid])

  const friendIds = useMemo(() => userDoc?.friends || [], [userDoc])
  const friendKey = friendIds.join(',')

  useEffect(() => {
    if (!uid || !friendIds.length) {
      setFriends([])
      setFriendRecipes([])
      return
    }
    let cancelled = false
    ;(async () => {
      const profiles = await Promise.all(friendIds.map(async (fid) => {
        const s = await getDoc(doc(db, 'profiles', fid))
        return s.exists() ? { uid: fid, ...s.data() } : null
      }))
      const recipes = []
      for (let i = 0; i < friendIds.length; i += 30) {
        const chunk = friendIds.slice(i, i + 30)
        const s = await getDocs(query(collection(db, 'recipes'), where('ownerUid', 'in', chunk), where('shared', '==', true)))
        recipes.push(...s.docs.map((d) => ({ ...d.data(), id: d.id })))
      }
      if (cancelled) return
      setFriends(profiles.filter(Boolean))
      setFriendRecipes(recipes)
    })().catch((e) => setError(e.message))
    return () => {
      cancelled = true
    }
    // friendKey captures friendIds' contents
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, friendKey])

  const cloud = Boolean(uid)
  const diets = cloud ? profile?.diets || [] : local.diets
  const displayName = cloud ? profile?.displayName || authUser.displayName || '' : local.displayName
  const saved = cloud ? userDoc?.saved || [] : local.saved
  // Saved components are stored with the person's recipes, marked kind: 'component'.
  const own = cloud ? cloudRecipes : local.myRecipes
  const myRecipes = useMemo(() => own.filter((r) => r.kind !== 'component'), [own])
  const myComponents = useMemo(() => own.filter((r) => r.kind === 'component'), [own])
  const plans = cloud ? cloudPlans : local.plans
  const grocery = cloud ? userDoc?.grocery || {} : local.grocery
  const unitSystem = (cloud ? userDoc?.units : local.units) || 'recipe'

  const run = useCallback((p) => Promise.resolve(p).catch((e) => setError(e.message)), [])

  const api = useMemo(() => ({
    setDiets: (next) => cloud
      ? run(updateDoc(doc(db, 'profiles', uid), { diets: next }))
      : setLocal((l) => ({ ...l, diets: next })),
    setDisplayName: (name) => cloud
      ? run(updateDoc(doc(db, 'profiles', uid), { displayName: name }))
      : setLocal((l) => ({ ...l, displayName: name })),
    setUnitSystem: (next) => cloud
      ? run(updateDoc(doc(db, 'users', uid), { units: next }))
      : setLocal((l) => ({ ...l, units: next })),
    toggleSaved: (recipeId) => {
      const isSaved = saved.includes(recipeId)
      if (cloud) return run(updateDoc(doc(db, 'users', uid), { saved: isSaved ? arrayRemove(recipeId) : arrayUnion(recipeId) }))
      setLocal((l) => ({ ...l, saved: isSaved ? l.saved.filter((x) => x !== recipeId) : [...l.saved, recipeId] }))
    },
    saveRecipe: (recipe) => {
      const id = recipe.id || newId('u-')
      const data = { ...recipe, id, source: 'user', updatedAt: Date.now() }
      if (cloud) {
        run(setDoc(doc(db, 'recipes', id), clean({ ...data, ownerUid: uid, ownerName: displayName })))
      } else {
        setLocal((l) => ({ ...l, myRecipes: [...l.myRecipes.filter((r) => r.id !== id), data] }))
      }
      return id
    },
    deleteRecipe: (id) => cloud
      ? run(deleteDoc(doc(db, 'recipes', id)))
      : setLocal((l) => ({ ...l, myRecipes: l.myRecipes.filter((r) => r.id !== id) })),
    setPlan: (week, plan) => cloud
      ? run(setDoc(doc(db, 'users', uid, 'plans', week), clean(plan)))
      : setLocal((l) => ({ ...l, plans: { ...l.plans, [week]: plan } })),
    setGroceryChecked: (week, ids) => cloud
      ? run(updateDoc(doc(db, 'users', uid), { [`grocery.${week}`]: ids }))
      : setLocal((l) => ({ ...l, grocery: { ...l.grocery, [week]: ids } })),
    addFriend: async (code) => {
      if (!cloud) throw new Error('Sign in to add friends.')
      const normalized = code.trim().toUpperCase()
      const s = await getDocs(query(collection(db, 'profiles'), where('friendCode', '==', normalized), limit(1)))
      if (s.empty) throw new Error('No one has that friend code.')
      const fid = s.docs[0].id
      if (fid === uid) throw new Error("That's your own code.")
      await updateDoc(doc(db, 'users', uid), { friends: arrayUnion(fid) })
      return s.docs[0].data().displayName
    },
    removeFriend: (fid) => {
      setActiveFriends((a) => a.filter((x) => x !== fid))
      return run(updateDoc(doc(db, 'users', uid), { friends: arrayRemove(fid) }))
    },
    toggleActiveFriend: (fid) => setActiveFriends((a) => (a.includes(fid) ? a.filter((x) => x !== fid) : [...a, fid])),
    signIn: () => run(signIn()),
    signOut: () => run(signOut()),
    clearError: () => setError(null),
  }), [cloud, uid, saved, displayName, run])

  const allRecipes = useMemo(() => {
    const mine = myRecipes.map((r) => ({ ...r, source: 'user' }))
    const theirs = friendRecipes.map((r) => ({ ...r, source: 'friend' }))
    return [...SEED_RECIPES, ...(importedRecipes || []), ...mine, ...theirs]
  }, [myRecipes, friendRecipes, importedRecipes])

  const recipeById = useMemo(() => Object.fromEntries(allRecipes.map((r) => [r.id, r])), [allRecipes])

  const value = {
    firebaseEnabled,
    authLoading: authUser === undefined,
    user: authUser || null,
    friendCode: profile?.friendCode || null,
    diets,
    displayName,
    saved,
    myRecipes,
    myComponents,
    plans,
    grocery,
    unitSystem,
    friends,
    activeFriends: activeFriends.filter((f) => friends.some((x) => x.uid === f)),
    allRecipes,
    recipeById,
    importedLoading: importedRecipes === null,
    error,
    ...api,
  }
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  return useContext(DataContext)
}
