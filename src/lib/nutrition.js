import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { NUTRIENT_KEYS, emptyNutrition } from '../data/nutrients.js'
import { SUBSTITUTIONS } from '../data/substitutions.js'
import { applyParts } from './components.js'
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
// with component changes (see components.js) and substitutions applied. `subs` maps the
// ingredient row's index, or its key in a replaced component, to a substitute id.
export function resolveRecipe(recipe, { servings, subs = {}, parts } = {}) {
  const target = servings || recipe.servings
  const scale = target / recipe.servings
  return (parts ? applyParts(recipe, parts) : recipe).ingredients.map((row, i) => {
    const index = row.key ?? i
    const qty = row.qty * scale
    const originalGrams = toGrams(row.ingredientId, qty, row.unit)
    const subId = subs[index]
    const option = subId && (SUBSTITUTIONS[row.ingredientId] || []).find((s) => s.id === subId)
    if (!option) {
      return { ...row, base: row, index, qty, grams: originalGrams, originalId: row.ingredientId, substituted: false }
    }
    return { ...substituteRow(row, option, qty), comp: row.comp, base: row, index, originalId: row.ingredientId, substituted: true }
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

// A copy of a recipe with its component changes and swaps written in, ready for the editor.
export function withChanges(recipe, { parts, subs } = {}) {
  const eff = parts ? applyParts(recipe, parts) : recipe
  const ingredients = resolveRecipe(recipe, { parts, subs }).map(({ ingredientId, qty, unit, prep, comp }) => (
    { ingredientId, qty: Math.round(qty * 1000) / 1000, unit, prep: prep || '', ...(comp ? { comp } : {}) }))
  const { title, description, servings, minutes, meal, styles, citation, book } = eff
  return { title, description: description || '', servings, minutes, meal: meal || ['dinner'], styles: styles || [], citation: citation || null, book: book || null, components: eff.components || [], ingredients, steps: eff.steps, stepComps: eff.stepComps || [] }
}
