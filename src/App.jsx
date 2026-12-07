import { HashRouter, Route, Routes } from 'react-router-dom'
import { DataProvider } from './state/DataContext.jsx'
import Layout from './components/Layout.jsx'
import Explore from './pages/Explore.jsx'
import Ingredient from './pages/Ingredient.jsx'
import Recipes from './pages/Recipes.jsx'
import Recipe from './pages/Recipe.jsx'
import ChefRecipes from './pages/ChefRecipes.jsx'
import RecipeEditor from './pages/RecipeEditor.jsx'
import MyRecipes from './pages/MyRecipes.jsx'
import Planner from './pages/Planner.jsx'
import Grocery from './pages/Grocery.jsx'
import Friends from './pages/Friends.jsx'
import Settings from './pages/Settings.jsx'
import Admin from './pages/Admin.jsx'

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
            <Route path="chef-recipes" element={<ChefRecipes />} />
            <Route path="my-recipes" element={<MyRecipes />} />
            <Route path="my-recipes/new" element={<RecipeEditor />} />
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
