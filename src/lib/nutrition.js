import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { NUTRIENT_KEYS, emptyNutrition } from '../data/nutrients.js'
import { SUBSTITUTIONS } from '../data/substitutions.js'
import { toGrams, gramsPerUnit, unitFits } from './units.js'

export function nutritionForGrams(ingredientId, grams) {
  const ing = INGREDIENT_BY_ID[ingredientId]
  const out = emptyNutrition()
  if (!ing) return out
  for (const k of NUTRIENT_KEYS) out[k] = (ing.nutrition[k] * grams) / 100
  return out
}

export function addNutrition(a, b, factor = 1) {
  const out = { ...a }
  for (const k of NUTRIENT_KEYS) out[k] = (a[k] || 0) + (b[k] || 0) * factor
  return out
}

export function scaleNutrition(a, factor) {
  const out = {}
  for (const k of NUTRIENT_KEYS) out[k] = (a[k] || 0) * factor
  return out
}

// Builds the effective ingredient list for a recipe at a given number of servings,
// with substitutions applied. `subs` maps the ingredient row index to a substitute id.
export function resolveRecipe(recipe, { servings, subs = {} } = {}) {
  const target = servings || recipe.servings
  const scale = target / recipe.servings
  return recipe.ingredients.map((row, index) => {
    const qty = row.qty * scale
    const originalGrams = toGrams(row.ingredientId, qty, row.unit)
    const subId = subs[index]
    const option = subId && (SUBSTITUTIONS[row.ingredientId] || []).find((s) => s.id === subId)
    if (!option) {
      return { ...row, index, qty, grams: originalGrams, originalId: row.ingredientId, substituted: false }
    }
    return { ...substituteRow(row, option, qty), index, originalId: row.ingredientId, substituted: true }
  })
}

// Amount of a substitute that replaces `qty` `unit` of the original row's ingredient.
export function substituteRow(row, option, qty = row.qty) {
  const grams = toGrams(row.ingredientId, qty, row.unit) * option.ratio
  if (unitFits(option.id, row.unit)) {
    return { ingredientId: option.id, unit: row.unit, qty: grams / gramsPerUnit(option.id, row.unit), grams, prep: option.note || '' }
  }
  return { ingredientId: option.id, unit: 'g', qty: grams, grams, prep: option.note || '' }
}

export function rowsNutrition(rows) {
  return rows.reduce((acc, r) => addNutrition(acc, nutritionForGrams(r.ingredientId, r.grams)), emptyNutrition())
}

export function recipeNutrition(recipe, opts = {}) {
  const servings = opts.servings || recipe.servings
  const rows = resolveRecipe(recipe, { ...opts, servings })
  const total = rowsNutrition(rows)
  return { rows, total, perServing: scaleNutrition(total, 1 / servings), servings }
}

export function netCarbs(n) {
  return Math.max(0, (n.carbs || 0) - (n.fiber || 0))
}
