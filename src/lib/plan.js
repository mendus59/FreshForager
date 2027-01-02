import { INGREDIENT_BY_ID, CATEGORIES } from '../data/ingredients.js'
import { emptyNutrition } from '../data/nutrients.js'
import { addNutrition, recipeNutrition } from './nutrition.js'
import { displayAmount } from './units.js'

export function entryNutrition(entry, recipe) {
  return recipeNutrition(recipe, { servings: entry.servings || recipe.servings, subs: entry.subs || {}, parts: entry.parts })
}

// Nutrition for one person, assuming they eat one serving of each planned meal.
export function weekNutrition(entries, recipeById) {
  const days = Array.from({ length: 7 }, () => emptyNutrition())
  let total = emptyNutrition()
  for (const e of entries) {
    const recipe = recipeById[e.recipeId]
    if (!recipe) continue
    const { perServing } = entryNutrition(e, recipe)
    days[e.day] = addNutrition(days[e.day], perServing)
    total = addNutrition(total, perServing)
  }
  const plannedDays = days.filter((d) => d.kcal > 0).length
  return { days, total, plannedDays }
}

// Aggregated shopping list for the given plan entries.
export function groceryList(entries, recipeById, system = 'recipe') {
  const items = new Map()
  for (const e of entries) {
    const recipe = recipeById[e.recipeId]
    if (!recipe) continue
    const { rows } = entryNutrition(e, recipe)
    for (const row of rows) {
      const it = items.get(row.ingredientId) || { id: row.ingredientId, grams: 0, units: {}, recipes: new Set() }
      it.grams += row.grams
      it.units[row.unit] = (it.units[row.unit] || 0) + row.qty
      it.recipes.add(recipe.title)
      items.set(row.ingredientId, it)
    }
  }
  const list = [...items.values()].map((it) => {
    const ing = INGREDIENT_BY_ID[it.id]
    const unitKeys = Object.keys(it.units)
    const amount = unitKeys.length === 1
      ? displayAmount(it.id, it.units[unitKeys[0]], unitKeys[0], system)
      : system === 'recipe' ? formatGrams(it.grams) : displayAmount(it.id, it.grams, 'g', system)
    return { id: it.id, name: ing.name, cat: ing.cat, amount, grams: it.grams, recipes: [...it.recipes] }
  })
  const groups = Object.entries(CATEGORIES)
    .map(([cat, label]) => ({ cat, label, items: list.filter((i) => i.cat === cat).sort((a, b) => a.name.localeCompare(b.name)) }))
    .filter((g) => g.items.length)
  return groups
}

function formatGrams(g) {
  if (g >= 1000) return `${(Math.round(g / 100) / 10).toString()} kg`
  if (g >= 10) return `${Math.round(g)} g`
  return `${Math.round(g * 10) / 10} g`
}
