import { INGREDIENT_BY_ID } from '../data/ingredients.js'
import { netCarbs } from './nutrition.js'

export const DIETS = [
  { id: 'mediterranean', label: 'Mediterranean', desc: 'Vegetables, olive oil, legumes, fish and whole grains.' },
  { id: 'vegetarian', label: 'Vegetarian', desc: 'No meat, poultry or seafood.' },
  { id: 'vegan', label: 'Vegan', desc: 'No animal products, including dairy, eggs and honey.' },
  { id: 'pescetarian', label: 'Pescetarian', desc: 'Seafood, but no meat or poultry.' },
  { id: 'keto', label: 'Keto', desc: '≤ 12 g net carbs per serving; no grains, legumes or added sweeteners.' },
  { id: 'low-carb', label: 'Low-carb', desc: '≤ 30 g net carbs per serving.' },
  { id: 'paleo', label: 'Paleo', desc: 'No grains, legumes, dairy, soy or refined sugar.' },
  { id: 'gluten-free', label: 'Gluten-free', desc: 'No wheat, barley or rye.' },
  { id: 'dairy-free', label: 'Dairy-free', desc: 'No milk, butter, cream, yogurt or cheese.' },
  { id: 'nut-free', label: 'Nut-free', desc: 'No tree nuts or peanuts.' },
  { id: 'high-protein', label: 'High-protein', desc: '≥ 25 g protein per serving.' },
]

export const DIET_BY_ID = Object.fromEntries(DIETS.map((d) => [d.id, d]))

// Tags that depend only on what is in the food: the ingredient flags each one rules out.
// A recipe has one of these exactly when every one of its components does.
const WITHOUT = {
  vegetarian: ['meat', 'poultry', 'fish', 'shellfish'],
  vegan: ['meat', 'poultry', 'fish', 'shellfish', 'dairy', 'egg', 'honey'],
  pescetarian: ['meat', 'poultry'],
  paleo: ['grain', 'legume', 'dairy', 'soy', 'sugar'],
  'gluten-free': ['gluten'],
  'dairy-free': ['dairy'],
  'nut-free': ['nut', 'peanut'],
}

const flagsOf = (rows) => new Set(rows.flatMap((r) => INGREDIENT_BY_ID[r.ingredientId]?.flags || []))
const none = (flags, names) => !names.some((n) => flags.has(n))

// Tags for one component. Keto, low-carb and high-protein are limits on a whole serving, which
// the parts add up to, so they are only worked out for the recipe.
export function ingredientTags(rows) {
  const flags = flagsOf(rows)
  return DIETS.map((d) => d.id).filter((id) => WITHOUT[id] && none(flags, WITHOUT[id]))
}

// rows: resolved ingredient rows; perServing: nutrition per serving; styles: explicit tags.
// Components that aren't filled in yet have no rows, so they don't rule anything out.
export function dietTags(rows, perServing, styles = []) {
  const tags = new Set(ingredientTags(rows))
  const nc = netCarbs(perServing)
  if (styles.includes('mediterranean')) tags.add('mediterranean')
  if (nc <= 12 && none(flagsOf(rows), ['grain', 'legume', 'sweetener'])) tags.add('keto')
  if (nc <= 30) tags.add('low-carb')
  if ((perServing.protein || 0) >= 25) tags.add('high-protein')
  return DIETS.map((d) => d.id).filter((id) => tags.has(id))
}

export function matchesDiets(tags, required) {
  return required.every((d) => tags.includes(d))
}
