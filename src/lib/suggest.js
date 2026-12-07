import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { seasonality } from './recipes.js'

// Ingredients that pair with the selection, best first. Ingredients that pair with more
// of the selected items rank higher; in-season items get a boost.
export function suggestPairings(selectedIds, month, { limit = 24 } = {}) {
  const selected = new Set(selectedIds)
  const scores = new Map()
  for (const id of selectedIds) {
    for (const pid of INGREDIENT_BY_ID[id]?.pairs || []) {
      if (selected.has(pid)) continue
      const entry = scores.get(pid) || { id: pid, with: [] }
      entry.with.push(id)
      scores.set(pid, entry)
    }
  }
  return [...scores.values()]
    .map((e) => {
      const ing = INGREDIENT_BY_ID[e.id]
      const seasonal = ing.months.includes(month) && !ing.staple
      return { ...e, ingredient: ing, inSeason: ing.months.includes(month), score: e.with.length * 2 + (seasonal ? 1.5 : 0) + (ing.staple ? -0.5 : 0) }
    })
    .sort((a, b) => b.score - a.score || a.ingredient.name.localeCompare(b.ingredient.name))
    .slice(0, limit)
}

// Scores recipes against the selected ingredients and the extra pairings the user picked.
export function suggestRecipes(recipes, { selected = [], extras = [], month }) {
  const sel = new Set(selected)
  const ext = new Set(extras)
  return recipes
    .map((recipe) => {
      const ids = new Set(recipe.ingredients.map((r) => r.ingredientId))
      const matchedSelected = [...sel].filter((id) => ids.has(id))
      const matchedExtras = [...ext].filter((id) => ids.has(id))
      const season = seasonality(recipe, month)
      const score = matchedSelected.length * 3 + matchedExtras.length * 1.5 + season.score * 2
      return { recipe, matchedSelected, matchedExtras, season, score }
    })
    .filter((r) => (sel.size ? r.matchedSelected.length > 0 : true))
    .sort((a, b) => b.score - a.score)
}
