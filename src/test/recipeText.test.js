import { describe, expect, it } from 'vitest'
import { parseRecipeText } from '../lib/recipeText.js'
import { parseIngredientLine } from '../lib/ingredientParse.js'

const PAGE = `CHANTERELLE AND LEEK TART
A rich, savory tart that celebrates the autumn harvest in the forests of Oregon.
Serves 6
Prep time 20 minutes, Cook time 40 minutes

Ingredients
1 sheet puff pastry, thawed
2 tablespoons unsalted butter
1 lb chanterelle mushrooms, cleaned
and torn
2 leeks, white parts only, thinly sliced
3 cloves garlic, minced
1/2 cup heavy cream
2 large eggs
l cup grated Gruyère
Salt and pepper to taste

Method
1. Heat the oven to 400°F. Roll out the pastry and
fit it into a tart pan.
2. Melt the butter in a skillet and cook the mushrooms until
golden, about 8 minutes. Add the leeks and garlic.
3. Whisk the cream and eggs, stir in the cheese and
vegetables, pour into the shell and bake for 30 minutes.`

describe('parseRecipeText', () => {
  const r = parseRecipeText(PAGE)
  it('finds title, servings and time', () => {
    expect(r.title).toBe('Chanterelle and Leek Tart')
    expect(r.servings).toBe(6)
    expect(r.minutes).toBe(60)
    expect(r.description).toMatch(/savory tart/)
  })
  it('reads ingredient lines and maps them to the catalog', () => {
    expect(r.ingredients.map((i) => i.original)).toHaveLength(9)
    const byName = Object.fromEntries(r.ingredients.map((i) => [i.ingredientId, i]))
    expect(byName.chanterelles?.unit).toBe('g')
    expect(byName.chanterelles?.qty).toBeCloseTo(453.6)
    expect(byName.garlic).toMatchObject({ qty: 3, unit: 'clove' })
    expect(byName.butter).toMatchObject({ qty: 2, unit: 'tbsp' })
    expect(r.ingredients.find((i) => i.original.includes('Gruy')).qty).toBe(1)
    console.log(r.ingredients.map((i) => `${i.qty} ${i.unit} ${i.ingredientId || '??' + i.name} | ${i.prep}`).join('\n'))
  })
  it('joins wrapped method lines into numbered steps', () => {
    expect(r.steps).toHaveLength(3)
    expect(r.steps[0]).toBe('Heat the oven to 400°F. Roll out the pastry and fit it into a tart pan.')
  })
})

describe('without headings', () => {
  it('splits ingredients from method', () => {
    const r = parseRecipeText(`Simple Nettle Soup\nMakes 4 servings\n2 tbsp olive oil\n1 onion, diced\n4 cups chicken stock\nHeat the oil in a large pot and soften the onion for five minutes.\nAdd the stock and simmer.`)
    expect(r.title).toBe('Simple Nettle Soup')
    expect(r.servings).toBe(4)
    expect(r.ingredients).toHaveLength(3)
    expect(r.steps.length).toBeGreaterThan(0)
  })
})

describe('parseIngredientLine', () => {
  it('handles packages and fractions', () => {
    expect(parseIngredientLine('2 (15 ounce) cans black beans, rinsed')).toMatchObject({ qty: 850.5, unit: 'g', prep: 'rinsed' })
    expect(parseIngredientLine('½ teaspoon kosher salt')).toMatchObject({ qty: 0.5, unit: 'tsp', ingredientId: 'salt' })
  })
})

describe('capitalised ingredient lines', () => {
  it('are not read as numbered steps', () => {
    const r = parseRecipeText(`Leek Soup\nIngredients\n2 Leeks, sliced\n1 Onion\nMethod\n1. Cook the leeks.`)
    expect(r.ingredients.map((i) => i.ingredientId)).toEqual(['leeks', 'onions'])
    expect(r.steps).toEqual(['Cook the leeks.'])
  })
})
