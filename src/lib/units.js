import { INGREDIENT_BY_ID } from '../data/ingredients.js'

// Generic grams-per-unit, used when an ingredient does not define its own.
export const DEFAULT_UNIT_GRAMS = {
  g: 1, kg: 1000, oz: 28.35, lb: 453.6, ml: 1, l: 1000,
  tsp: 5, tbsp: 15, cup: 240, pinch: 0.4,
  each: 100, clove: 3, can: 240, slice: 30, bunch: 150, fillet: 170, head: 500, block: 400,
}
// Units whose weight does not depend on what the ingredient is.
const MASS_UNITS = new Set(['g', 'kg', 'oz', 'lb'])

export const UNIT_OPTIONS = ['g', 'kg', 'oz', 'lb', 'ml', 'tsp', 'tbsp', 'cup', 'each', 'clove', 'can', 'slice', 'bunch', 'pinch']

export function gramsPerUnit(ingredientId, unit) {
  if (MASS_UNITS.has(unit)) return DEFAULT_UNIT_GRAMS[unit]
  const ing = INGREDIENT_BY_ID[ingredientId]
  return ing?.units?.[unit] ?? DEFAULT_UNIT_GRAMS[unit] ?? 1
}

export function toGrams(ingredientId, qty, unit) {
  return (Number(qty) || 0) * gramsPerUnit(ingredientId, unit)
}

// True when `unit` makes sense for `ingredientId` (it is a mass/volume unit or the
// ingredient defines it explicitly).
export function unitFits(ingredientId, unit) {
  if (MASS_UNITS.has(unit) || ['ml', 'l', 'tsp', 'tbsp', 'cup', 'pinch'].includes(unit)) return true
  return !!INGREDIENT_BY_ID[ingredientId]?.units?.[unit]
}

const FRACTIONS = [[0.125, '⅛'], [0.25, '¼'], [0.333, '⅓'], [0.5, '½'], [0.667, '⅔'], [0.75, '¾']]

export function formatQty(q) {
  if (!isFinite(q)) return ''
  if (q >= 20) return String(Math.round(q))
  const whole = Math.floor(q)
  const frac = q - whole
  if (frac < 0.06) return String(whole || (q > 0 ? '<0.1' : 0))
  if (frac > 0.94) return String(whole + 1)
  const match = FRACTIONS.find(([v]) => Math.abs(v - frac) < 0.05)
  if (match) return whole ? `${whole} ${match[1]}` : match[1]
  return (Math.round(q * 10) / 10).toString()
}

export function formatAmount(qty, unit) {
  const q = formatQty(qty)
  if (unit === 'each') return q
  if (unit === 'g' && qty >= 1000) return `${formatQty(qty / 1000)} kg`
  if (unit === 'ml' && qty >= 1000) return `${formatQty(qty / 1000)} l`
  return `${q} ${unit}`
}
