import { describe, expect, it } from 'vitest'
import { buildParts } from '../lib/componentParse.js'
import { applyParts, asReplacement, guessType, placeholderLabel, placeholders } from '../lib/components.js'
import { ingredientTags } from '../lib/diets.js'
import { recipeNutrition } from '../lib/nutrition.js'
import { groceryList } from '../lib/plan.js'
import { analyze } from '../lib/recipes.js'
import { parseRecipeText } from '../lib/recipeText.js'

const row = (ingredientId, qty, unit, comp) => ({ ingredientId, qty, unit, prep: '', comp })
const PIZZA = {
  id: 'p', title: 'Pizza', servings: 2, minutes: 0, styles: [],
  components: [{ id: 'd', name: 'Dough', type: 'dough' }, { id: 's', name: 'Cream sauce', type: 'sauce' }, { id: 't', name: 'Pizza', type: 'assembly', uses: ['d', 's'] }],
  ingredients: [row('rye-flour', 300, 'g', 'd'), row('butter', 50, 'g', 's'), row('heavy-cream', 200, 'g', 's'), row('mozzarella', 100, 'g', 't')],
  steps: ['Knead.', 'Simmer.', 'Spread the sauce and bake.'], stepComps: ['d', 's', 't'],
}
const PESTO = { id: 'x', kind: 'component', title: 'Pesto', type: 'sauce', ingredients: [row('basil', 50, 'g'), row('olive-oil', 80, 'g')], steps: ['Blend.'] }

describe('changing components', () => {
  it('skips a component everywhere', () => {
    const parts = { s: { skip: true } }
    const r = applyParts(PIZZA, parts)
    expect(r.steps).toEqual(['Knead.', 'Spread the sauce and bake.'])
    expect(r.components.find((c) => c.id === 't').uses).toEqual(['d'])
    expect(recipeNutrition(PIZZA, { parts }).perServing.fat).toBeLessThan(recipeNutrition(PIZZA).perServing.fat)
  })
  it('replaces a component, in any amount, with swaps and servings still working', () => {
    const parts = { s: { replace: asReplacement(PESTO), amount: 0.5 } }
    expect(applyParts(PIZZA, parts).steps).toEqual(['Knead.', 'Blend.', 'Spread the sauce and bake.'])
    const { rows } = recipeNutrition(PIZZA, { parts, servings: 4 })
    expect(rows.map((r) => [r.index, r.ingredientId, r.qty])).toEqual([[0, 'rye-flour', 600], ['s_0', 'basil', 50], ['s_1', 'olive-oil', 80], [3, 'mozzarella', 200]])
    const items = groceryList([{ recipeId: 'p', servings: 2, parts }], { p: PIZZA }).flatMap((g) => g.items.map((i) => i.id))
    expect(items).toContain('basil')
    expect(items).not.toContain('butter')
  })
  it('changes nothing without changes', () => expect(applyParts(PIZZA, {})).toBe(PIZZA))
})

describe('diet tags of components', () => {
  const of = (r, c) => ingredientTags(r.ingredients.filter((x) => x.comp === c))
  const linked = { ...PIZZA, components: PIZZA.components.map((c) => (c.id === 'd' ? { ...c, link: 'https://x.com/dough' } : c)), ingredients: PIZZA.ingredients.filter((r) => r.comp !== 'd') }
  it('gives each component its own tags, and the recipe those they all have', () => {
    expect(of(PIZZA, 'd')).toEqual(expect.arrayContaining(['vegan', 'dairy-free']))
    expect(of(PIZZA, 'd')).not.toContain('gluten-free')
    expect(of(PIZZA, 's')).toContain('gluten-free')
    const all = PIZZA.components.map((c) => of(PIZZA, c.id))
    const shared = all[0].filter((t) => all.every((x) => x.includes(t)))
    expect(analyze(PIZZA).tags.filter((t) => !['keto', 'low-carb', 'high-protein'].includes(t))).toEqual(shared)
  })
  it('lets a component that is not filled in be anything', () => {
    expect(analyze(linked).tags).toContain('gluten-free')
    expect(placeholders(linked.components, linked.ingredients).map(placeholderLabel)).toEqual(['Any dough'])
    expect(placeholders(linked.components, PIZZA.ingredients)).toEqual([])
    expect(placeholders(applyParts(linked, { d: { skip: true } }).components, linked.ingredients)).toEqual([])
  })
})

describe('finding components', () => {
  it('reads headings in cookbook or pasted text', () => {
    const r = parseRecipeText('Berry Tart\nServes 8\nIngredients\nFor the crust:\n1 cup flour\n4 tbsp butter\nFor the filling:\n2 cups blueberries\n1/2 cup sugar\nMethod\nFor the crust:\n1. Rub the butter into the flour.\nFor the filling:\n1. Cook the berries.')
    expect(r.components.map((c) => c.name)).toEqual(['Crust', 'Filling'])
    expect(r.ingredients.map((i) => i.comp)).toEqual(['c1', 'c1', 'c2', 'c2'])
    expect(r.stepComps).toEqual(['c1', 'c2'])
  })
  it('only suggests parts from wording when several lines agree', () => {
    const lines = ['2 tbsp butter, for the sauce', '1 cup heavy cream, for the sauce', '1 lb spaghetti'].map((text) => ({ text }))
    const r = buildParts({ lines, steps: [] })
    expect(r.partsGuessed).toBe(true)
    expect(r.components).toHaveLength(2)
    expect(buildParts({ lines: lines.slice(1), steps: [] }).components).toEqual([])
  })
  it('keeps the order of steps that have no headings', () => {
    const lines = [{ text: '3 oz dried morels', group: 'Sauce' }, { text: '1 cup heavy cream', group: 'Sauce' }, { text: '1 lb spaghetti', group: 'Pasta' }]
    const steps = ['Simmer the cream.', 'Boil the spaghetti.', 'Toss with the cream.'].map((text) => ({ text }))
    const r = buildParts({ lines, steps })
    expect(r.steps).toEqual(steps.map((s) => s.text))
    expect(r.stepComps).toEqual(['c1', 'c2', 'c2'])
  })
  it('does not mistake an ingredient for a component of the same name', () => {
    const r = buildParts({ lines: [{ text: '3 shallots', group: 'Shallots' }, { text: '2 shallots, minced', group: 'Sauce' }], steps: [] })
    expect(r.ingredients).toHaveLength(2)
  })
  it('guesses types', () => expect(['Pizza dough', 'Tomato sauce', 'Lemon vinaigrette', 'To assemble'].map((n) => guessType(n))).toEqual(['dough', 'sauce', 'dressing', 'assembly']))
})
