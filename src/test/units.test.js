import { describe, expect, it } from 'vitest'
import { SEED_RECIPES } from '../data/recipes.js'
import { convertAmount, displayAmount, unitFits } from '../lib/units.js'

describe('unit systems', () => {
  it('converts weights to cups using the ingredient density', () => {
    expect(displayAmount('sugar', 200, 'g', 'us')).toBe('1 cup')
    expect(displayAmount('milk', 250, 'ml', 'us')).toBe('1 cup')
    expect(convertAmount('olive-oil', 30, 'g', 'us').unit).toBe('tbsp')
  })
  it('keeps produce, meat and fish as weights in US mode', () => {
    expect(convertAmount('salmon', 300, 'g', 'us')).toEqual({ qty: 11, unit: 'oz' })
    expect(convertAmount('asparagus', 900, 'g', 'us').unit).toBe('lb')
  })
  it('converts cups to grams, or millilitres for liquids, in metric mode', () => {
    expect(convertAmount('sugar', 1, 'cup', 'metric').unit).toBe('g')
    expect(displayAmount('milk', 1.5, 'cup', 'metric')).toBe('360 ml')
    expect(convertAmount('salt', 1, 'tsp', 'metric')).toEqual({ qty: 1, unit: 'tsp' })
  })
  it('leaves counted units and the as-written setting alone', () => {
    expect(convertAmount('garlic', 2, 'clove', 'us')).toEqual({ qty: 2, unit: 'clove' })
    expect(convertAmount('sugar', 200, 'g', 'recipe')).toEqual({ qty: 200, unit: 'g' })
  })
  it('only produces units that fit the ingredient', () => {
    for (const system of ['metric', 'us']) {
      for (const r of SEED_RECIPES) for (const i of r.ingredients) {
        const c = convertAmount(i.ingredientId, i.qty, i.unit, system)
        expect(unitFits(i.ingredientId, c.unit), `${r.id}: ${c.unit} ${i.ingredientId}`).toBe(true)
        expect(Number.isFinite(c.qty)).toBe(true)
      }
    }
  })
})
