import { describe, it, expect } from 'vitest'
import { INGREDIENTS, INGREDIENT_BY_ID } from '../data/ingredients.js'
import { SEED_RECIPES } from '../data/recipes.js'
import housePartsText from '../data/recipes/house-parts.txt?raw'
import { COMPONENT_TYPES } from '../lib/components.js'
import { SUBSTITUTIONS } from '../data/substitutions.js'
import { analyze } from '../lib/recipes.js'
import { recipeNutrition } from '../lib/nutrition.js'
import { suggestPairings, suggestRecipes } from '../lib/suggest.js'
import { unitFits } from '../lib/units.js'
import { parseRecipes, partLines } from '../data/recipes/parse.js'

describe('seed data', () => {
  it('has unique ingredient ids and 18 nutrients each', () => {
    expect(new Set(INGREDIENTS.map((i) => i.id)).size).toBe(INGREDIENTS.length)
    for (const i of INGREDIENTS) expect(Object.keys(i.nutrition)).toHaveLength(18)
  })
  it('recipes reference known ingredients', () => {
    for (const r of SEED_RECIPES) for (const row of r.ingredients) expect(INGREDIENT_BY_ID[row.ingredientId], `${r.id}: ${row.ingredientId}`).toBeTruthy()
  })
  it('substitutions reference known ingredients', () => {
    for (const [k, list] of Object.entries(SUBSTITUTIONS)) {
      expect(INGREDIENT_BY_ID[k], k).toBeTruthy()
      for (const s of list) expect(INGREDIENT_BY_ID[s.id], `${k} -> ${s.id}`).toBeTruthy()
    }
  })
  it('recipes have plausible calories per serving', () => {
    for (const r of SEED_RECIPES) {
      const { perServing } = analyze(r)
      expect(perServing.kcal, r.id).toBeGreaterThan(r.chef ? 5 : 20)
      expect(perServing.kcal, r.id).toBeLessThan(r.chef ? 2500 : 1200)
    }
  })
})

describe('diet tags', () => {
  const tags = (id) => analyze(SEED_RECIPES.find((r) => r.id === id)).tags
  it('tags vegan and keto recipes', () => {
    expect(tags('butternut-ginger-soup')).toContain('vegan')
    expect(tags('dungeness-crab-cakes')).toContain('keto')
    expect(tags('dungeness-crab-cakes')).toContain('gluten-free')
    expect(tags('salmon-dill-yogurt')).toContain('pescetarian')
    expect(tags('salmon-dill-yogurt')).not.toContain('vegetarian')
    expect(tags('wild-greens-pesto-pasta')).not.toContain('gluten-free')
  })
  it('substitutions change tags', () => {
    const r = SEED_RECIPES.find((x) => x.id === 'porcini-pasta')
    const idx = r.ingredients.findIndex((x) => x.ingredientId === 'pasta')
    const { rows } = recipeNutrition(r, { subs: { [idx]: 'zucchini' } })
    expect(rows[idx].ingredientId).toBe('zucchini')
    expect(rows.some((x) => x.ingredientId === 'pasta')).toBe(false)
  })
  it('scales servings', () => {
    const r = SEED_RECIPES[0]
    const a = recipeNutrition(r)
    const b = recipeNutrition(r, { servings: r.servings * 2 })
    expect(b.total.kcal).toBeCloseTo(a.total.kcal * 2)
    expect(b.perServing.kcal).toBeCloseTo(a.perServing.kcal)
  })
})

describe('suggestions', () => {
  it('suggests pairings and recipes', () => {
    const p = suggestPairings(['asparagus'], 5)
    expect(p.map((x) => x.id)).toContain('morels')
    const recs = suggestRecipes(SEED_RECIPES, { selected: ['asparagus'], extras: ['morels'], month: 5 })
    expect(recs[0].recipe.id).toBe('morel-asparagus-risotto')
  })
})

describe('regions', () => {
  it('tags PNW ingredients and keeps general ones untagged', () => {
    expect(INGREDIENT_BY_ID.salmon.pnw).toBe(true)
    expect(INGREDIENT_BY_ID.chanterelles.pnw).toBe(true)
    expect(INGREDIENT_BY_ID.mango.pnw).toBe(false)
    expect(INGREDIENTS.length).toBeGreaterThan(180)
  })
  it('treats peanuts as not nut-free', () => {
    const tags = analyze(SEED_RECIPES.find((r) => r.id === 'peanut-noodles-tofu')).tags
    expect(tags).not.toContain('nut-free')
  })
})

describe('USDA data', () => {
  it('backs most ingredients with USDA nutrition', () => {
    const backed = INGREDIENTS.filter((i) => i.usda).length
    expect(backed).toBeGreaterThan(440)
    for (const i of INGREDIENTS) {
      for (const v of Object.values(i.nutrition)) expect(Number.isFinite(v), i.id).toBe(true)
    }
  })
  it('has sensible calories for whole foods', () => {
    expect(INGREDIENT_BY_ID.butter.nutrition.kcal).toBe(717)
    expect(INGREDIENT_BY_ID.elk.nutrition.protein).toBeGreaterThan(20)
  })
})

describe('recipe library', () => {
  it('has a large library with unique ids', () => {
    expect(SEED_RECIPES.length).toBeGreaterThan(240)
    expect(new Set(SEED_RECIPES.map((r) => r.id)).size).toBe(SEED_RECIPES.length)
  })

  it('gives every recipe steps, servings and a meal type', () => {
    for (const r of SEED_RECIPES) {
      expect(r.steps.length || (r.chef && r.citation?.url ? 1 : 0), r.id).toBeGreaterThan(0)
      expect(r.servings, r.id).toBeGreaterThan(0)
      expect(r.meal.length, r.id).toBeGreaterThan(0)
    }
  })

  it('uses units each ingredient understands', () => {
    for (const r of SEED_RECIPES) for (const i of r.ingredients) expect(unitFits(i.ingredientId, i.unit), `${r.id}: ${i.unit} ${i.ingredientId}`).toBe(true)
  })

  it('parses the text format, including citations', () => {
    const [r] = parseRecipes(`## test-dish | Test Dish | 2 | 10 | lunch,dinner | mediterranean | A test.
citation: Example Kitchen | https://example.com/dish
- 1.5 tbsp olive-oil | extra virgin
- 2 each eggs
> Do the thing.`)
    expect(r).toMatchObject({ id: 'test-dish', servings: 2, minutes: 10, meal: ['lunch', 'dinner'], styles: ['mediterranean'], citation: { name: 'Example Kitchen', url: 'https://example.com/dish' } })
    expect(r.ingredients[0]).toEqual({ ingredientId: 'olive-oil', qty: 1.5, unit: 'tbsp', prep: 'extra virgin' })
    expect(r.steps).toEqual(['Do the thing.'])
  })
})

describe('chef recipes', () => {
  it('are full recipes in the Recipes list, each with an ingredient list and a cited source', () => {
    const chefRecipes = SEED_RECIPES.filter((r) => r.chef)
    expect(chefRecipes.length).toBeGreaterThan(400)
    for (const r of chefRecipes) {
      expect(r.ingredients.length, r.id).toBeGreaterThan(0)
      expect(r.citation?.url, r.id).toMatch(/^https:\/\//)
    }
  })
})

describe('imported recipes', () => {
  const files = import.meta.glob('../data/recipes/imported/*.txt', { query: '?raw', import: 'default', eager: true })
  const recipes = Object.values(files).flatMap(parseRecipes)

  it('parses ratings', () => {
    const [r] = parseRecipes(`## t | T | 2 | 0 | dinner | | x
citation: Site | https://example.com/t
rating: 4.7 | 1234
- 1 cup rice
> Cook.`)
    expect(r.rating).toEqual({ value: 4.7, count: 1234 })
  })

  it('cite a source, keep known ingredients and units, and have steps or a method link', () => {
    const ids = new Set(SEED_RECIPES.map((r) => r.id))
    for (const r of recipes) {
      expect(ids.has(r.id), `duplicate id ${r.id}`).toBe(false)
      ids.add(r.id)
      expect(r.citation?.url, r.id).toMatch(/^https:\/\//)
      // Rated sites carry a rating; recipes from Patrick's own source list may not.
      if (r.rating) expect(r.rating.value, r.id).toBeGreaterThan(0)
      // Recipes from the Allrecipes data set have no steps; their method links to the source.
      expect(r.steps.length || (r.citation?.url ? 1 : 0), r.id).toBeGreaterThan(0)
      expect(r.servings, r.id).toBeGreaterThan(0)
      for (const i of r.ingredients) {
        expect(INGREDIENT_BY_ID[i.ingredientId], `${r.id}: ${i.ingredientId}`).toBeTruthy()
        expect(unitFits(i.ingredientId, i.unit), `${r.id}: ${i.unit} ${i.ingredientId}`).toBe(true)
      }
    }
  })
})

describe('stored components', () => {
  const files = import.meta.glob('../data/recipes/imported/*.txt', { query: '?raw', import: 'default', eager: true })
  const all = [...SEED_RECIPES, ...Object.values(files).flatMap(parseRecipes)].filter((r) => r.components)

  it('put every ingredient and step in a component, and every component to use', () => {
    expect(all.length).toBeGreaterThan(40)
    for (const r of all) {
      const ids = r.components.map((c) => c.id)
      expect(ids.length, r.id).toBeGreaterThan(1)
      expect(new Set(ids).size, r.id).toBe(ids.length)
      expect(r.stepComps, r.id).toHaveLength(r.steps.length)
      for (const c of r.components) {
        expect(c.name && COMPONENT_TYPES.includes(c.type), `${r.id}: ${c.name}`).toBe(true)
        for (const u of c.uses || []) expect(ids, `${r.id}: uses ${u}`).toContain(u)
      }
      for (const x of [...r.ingredients.map((i) => i.comp), ...r.stepComps]) expect(ids, r.id).toContain(x)
    }
  })

  it('house recipe parts cover each recipe exactly once, in step order', () => {
    const lines = housePartsText.split('\n').filter((l) => l && !l.startsWith('#'))
    const nums = (re) => (l) => [...l.matchAll(re)].flatMap((m) => m[1].trim().split(/\s+/).filter(Boolean).map(Number))
    for (const l of lines) {
      const r = SEED_RECIPES.find((x) => x.id === l.split(' = ')[0])
      expect(r?.components, l).toBeTruthy()
      const body = l.slice(l.indexOf('=') + 1)
      const count = (list) => list.map((_, i) => i)
      const ings = nums(/:([\d\s]*)\//g)(body)
      const steps = nums(/\/([\d\s]*)/g)(body)
      expect([...ings].sort((a, b) => a - b), r.id).toEqual(count(ings))
      expect(steps, r.id).toEqual(count(steps))
      expect(r.ingredients.every((i) => i.ingredientId) && r.steps.every(Boolean), r.id).toBe(true)
    }
  })

  it('reads back what it writes', () => {
    const r = all.find((x) => x.components.some((c) => c.uses))
    const [back] = parseRecipes([`## ${r.id} | T | 2 | 0 | dinner | | x`, ...partLines(r)].join('\n'))
    expect(back.components).toEqual(r.components)
    expect(back.ingredients).toEqual(r.ingredients)
    expect(back.stepComps).toEqual(r.stepComps)
  })
})
