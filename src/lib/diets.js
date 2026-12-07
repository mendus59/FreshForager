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

const has = (flags, ...names) => names.some((n) => flags.has(n))

// rows: resolved ingredient rows; perServing: nutrition per serving; styles: explicit tags.
export function dietTags(rows, perServing, styles = []) {
  const flags = new Set()
  for (const r of rows) for (const f of INGREDIENT_BY_ID[r.ingredientId]?.flags || []) flags.add(f)
  const tags = []
  const meatOrPoultry = has(flags, 'meat', 'poultry')
  const seafood = has(flags, 'fish', 'shellfish')
  if (styles.includes('mediterranean')) tags.push('mediterranean')
  if (!meatOrPoultry && !seafood) tags.push('vegetarian')
  if (!meatOrPoultry && !seafood && !has(flags, 'dairy', 'egg', 'honey')) tags.push('vegan')
  if (!meatOrPoultry) tags.push('pescetarian')
  const nc = netCarbs(perServing)
  if (nc <= 12 && !has(flags, 'grain', 'legume', 'sweetener')) tags.push('keto')
  if (nc <= 30) tags.push('low-carb')
  if (!has(flags, 'grain', 'legume', 'dairy', 'soy', 'sugar')) tags.push('paleo')
  if (!flags.has('gluten')) tags.push('gluten-free')
  if (!flags.has('dairy')) tags.push('dairy-free')
  if (!has(flags, 'nut', 'peanut')) tags.push('nut-free')
  if ((perServing.protein || 0) >= 25) tags.push('high-protein')
  return tags
}

export function matchesDiets(tags, required) {
  return required.every((d) => tags.includes(d))
}
