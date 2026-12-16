import { INGREDIENT_BY_ID } from '../data/ingredients.js'

// Generic grams-per-unit, used when an ingredient does not define its own.
export const DEFAULT_UNIT_GRAMS = {
  g: 1, kg: 1000, oz: 28.35, lb: 453.6, ml: 1, l: 1000,
  tsp: 5, tbsp: 15, cup: 240, pinch: 0.4,
  each: 100, clove: 3, can: 240, slice: 30, bunch: 150, fillet: 170, head: 500, block: 400,
}
// Units whose weight does not depend on what the ingredient is.
const MASS_UNITS = new Set(['g', 'kg', 'oz', 'lb'])

export const UNIT_OPTIONS = ['g', 'kg', 'oz', 'lb', 'ml', 'tsp', 'tbsp', 'cup', 'each', 'clove', 'can', 'slice', 'bunch', 'head', 'fillet', 'pinch']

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
  if (unit === 'cup' && qty > 1.06) return `${q} cups`
  return `${q} ${unit}`
}

// ---- Measurement system (Settings > Units) ----
// 'recipe' shows amounts as written; 'metric' uses grams and millilitres; 'us' uses
// cups, tablespoons, teaspoons, ounces and pounds.
export const UNIT_SYSTEMS = [
  { id: 'recipe', label: 'As written', desc: 'Show each recipe in the units it was written in.' },
  { id: 'metric', label: 'Metric', desc: 'Grams and millilitres. Spoon measures stay as they are.' },
  { id: 'us', label: 'US cups', desc: 'Cups, tablespoons and teaspoons, with ounces and pounds for produce, meat and fish.' },
]

const ML_PER = { ml: 1, l: 1000, tsp: 5, tbsp: 15, cup: 240 }
// Produce, meat and fish are bought and weighed, so US mode shows them in oz/lb.
const WEIGH_CATS = new Set(['vegetable', 'fruit', 'mushroom', 'wild green', 'protein', 'seafood'])
const LIQUID = /(^|-)(milk|cream|stock|broth|water|oil|vinegar|wine|juice|beer|cider|sake|syrup|molasses|agave|honey|kefir|buttermilk|half-and-half|sauce|liqueur|spirits|soda|coffee|tea|aminos)(-|$)/
const NOT_LIQUID = /cheese|chocolate|powder|oil-butter|whipped|spray|deep-frying|ice-cream|condensed/

export function isLiquid(ingredientId) {
  return LIQUID.test(ingredientId) && !NOT_LIQUID.test(ingredientId)
}

// Grams per millilitre, from the ingredient's own cup/tbsp/tsp weight, or null.
export function densityOf(ingredientId) {
  const u = INGREDIENT_BY_ID[ingredientId]?.units || {}
  if (u.cup) return u.cup / 240
  if (u.tbsp) return u.tbsp / 15
  if (u.tsp) return u.tsp / 5
  return isLiquid(ingredientId) ? 1 : null
}

function usVolume(ml) {
  if (ml >= 59) return { qty: ml / 240, unit: 'cup' }
  if (ml >= 14) return { qty: ml / 15, unit: 'tbsp' }
  return { qty: ml / 5, unit: 'tsp' }
}

function usWeight(grams) {
  const oz = grams / 28.35
  if (oz >= 15.5) return { qty: grams / 453.6, unit: 'lb' }
  return { qty: oz >= 2 ? Math.round(oz) : oz, unit: 'oz' }
}

// Converts an amount into the chosen system. Count units (each, clove, can, ...) and
// pinches never change; neither does anything already in the target system.
export function convertAmount(ingredientId, qty, unit, system = 'recipe') {
  const q = Number(qty) || 0
  if (system === 'us') {
    const density = densityOf(ingredientId)
    const weigh = WEIGH_CATS.has(INGREDIENT_BY_ID[ingredientId]?.cat) && !isLiquid(ingredientId)
    if (unit === 'g' || unit === 'kg') {
      const grams = q * DEFAULT_UNIT_GRAMS[unit]
      return density && !weigh ? usVolume(grams / density) : usWeight(grams)
    }
    if (unit === 'ml' || unit === 'l') return usVolume(q * ML_PER[unit])
    return { qty: q, unit }
  }
  if (system === 'metric') {
    if (unit === 'oz' || unit === 'lb') return { qty: q * DEFAULT_UNIT_GRAMS[unit], unit: 'g' }
    if (unit === 'cup') {
      if (isLiquid(ingredientId)) return { qty: q * 240, unit: 'ml' }
      return { qty: q * gramsPerUnit(ingredientId, 'cup'), unit: 'g' }
    }
    return { qty: q, unit }
  }
  return { qty: q, unit }
}

// formatAmount after converting into `system`.
export function displayAmount(ingredientId, qty, unit, system = 'recipe') {
  const c = convertAmount(ingredientId, qty, unit, system)
  if (system === 'metric' && (c.unit === 'g' || c.unit === 'ml') && c.qty >= 10 && c.qty < 1000) {
    return `${Math.round(c.qty / (c.qty >= 100 ? 5 : 1)) * (c.qty >= 100 ? 5 : 1)} ${c.unit}`
  }
  return formatAmount(c.qty, c.unit)
}
