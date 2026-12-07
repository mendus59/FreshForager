import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { recipeNutrition } from './nutrition.js'
import { dietTags } from './diets.js'

const cache = new WeakMap()

// Adds derived data (nutrition at default servings, diet tags) to a recipe.
export function analyze(recipe) {
  if (cache.has(recipe)) return cache.get(recipe)
  const { rows, total, perServing } = recipeNutrition(recipe)
  const tags = dietTags(rows, perServing, recipe.styles || [])
  const result = { total, perServing, tags }
  cache.set(recipe, result)
  return result
}

// Share of the recipe's seasonal (non-staple) ingredients that are in season in `month`.
export function seasonality(recipe, month) {
  const seasonal = recipe.ingredients.map((r) => INGREDIENT_BY_ID[r.ingredientId]).filter((i) => i && !i.staple)
  if (!seasonal.length) return { score: 1, inSeason: [], outOfSeason: [] }
  const inSeason = seasonal.filter((i) => i.months.includes(month))
  return {
    score: inSeason.length / seasonal.length,
    inSeason: inSeason.map((i) => i.id),
    outOfSeason: seasonal.filter((i) => !i.months.includes(month)).map((i) => i.id),
  }
}

// Fresh (non-staple) PNW ingredients the recipe uses.
export function pnwIngredients(recipe) {
  return recipe.ingredients.map((r) => INGREDIENT_BY_ID[r.ingredientId]).filter((i) => i && i.pnw && !i.staple)
}

export function usesForaged(recipe) {
  return recipe.ingredients.some((r) => INGREDIENT_BY_ID[r.ingredientId]?.forage)
}
