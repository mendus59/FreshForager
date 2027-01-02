import { Suspense, lazy } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DataProvider } from './state/DataContext.jsx'
import Layout from './components/Layout.jsx'
import Explore from './pages/Explore.jsx'
import Ingredient from './pages/Ingredient.jsx'
import Recipes from './pages/Recipes.jsx'
import Recipe from './pages/Recipe.jsx'
import RecipeEditor from './pages/RecipeEditor.jsx'
import MyRecipes from './pages/MyRecipes.jsx'
import Components from './pages/Components.jsx'
import Planner from './pages/Planner.jsx'
import Grocery from './pages/Grocery.jsx'
import Friends from './pages/Friends.jsx'
import Settings from './pages/Settings.jsx'
import Admin from './pages/Admin.jsx'

// The scanner pulls in the OCR engine and ingredient rules, so it loads on demand.
const ScanRecipe = lazy(() => import('./pages/ScanRecipe.jsx'))

// Shares the ingredient rules with the scanner.
const ImportRecipe = lazy(() => import('./pages/ImportRecipe.jsx'))

export default function App() {
  return (
    <DataProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Explore />} />
            <Route path="ingredient/:id" element={<Ingredient />} />
            <Route path="recipes" element={<Recipes />} />
            <Route path="recipe/:id" element={<Recipe />} />
            <Route path="chef-recipes" element={<Navigate to="/recipes" replace />} />
            <Route path="my-recipes" element={<MyRecipes />} />
            <Route path="my-recipes/new" element={<RecipeEditor />} />
            <Route path="my-recipes/scan" element={<Suspense fallback={<p className="muted">Loading…</p>}><ScanRecipe /></Suspense>} />
            <Route path="my-recipes/import" element={<Suspense fallback={<p className="muted">Loading…</p>}><ImportRecipe /></Suspense>} />
            <Route path="my-recipes/components" element={<Components />} />
            <Route path="my-recipes/:id/edit" element={<RecipeEditor />} />
            <Route path="planner" element={<Planner />} />
            <Route path="grocery" element={<Grocery />} />
            <Route path="friends" element={<Friends />} />
            <Route path="settings" element={<Settings />} />
            <Route path="admin" element={<Admin />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Route>
        </Routes>
      </HashRouter>
    </DataProvider>
  )
}
