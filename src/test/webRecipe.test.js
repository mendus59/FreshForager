import { describe, expect, it, vi } from 'vitest'
import { groupName } from '../lib/componentParse.js'
import { guessType } from '../lib/components.js'
import { fetchRecipe, parseRecipePage, recipeUrl, samePage, splitStored } from '../lib/webRecipe.js'

const URL_ = 'https://www.example.com/leek-soup/'
const ld = (data) => `<html><head><meta property="og:site_name" content="Example Kitchen"><script type="application/ld+json">${typeof data === 'string' ? data : JSON.stringify(data)}</script></head><body></body></html>`
const RECIPE = {
  '@type': 'Recipe',
  name: 'Leek &amp; Potato Soup',
  description: '<p>A cosy soup.</p>',
  recipeYield: ['6', '6 servings'],
  prepTime: 'PT15M',
  cookTime: 'PT1H',
  recipeCategory: 'Soup',
  recipeIngredient: ['2 tablespoons unsalted butter', '3 leeks, sliced', '&frac12; cup heavy cream', '1 teaspoon zzqx powder'],
  recipeInstructions: [
    { '@type': 'HowToSection', name: 'Base', itemListElement: [{ '@type': 'HowToStep', text: 'Melt the butter.' }, { '@type': 'HowToStep', text: 'Cook the leeks &amp; stir.' }] },
    { '@type': 'HowToStep', text: 'Add the cream.' },
  ],
}

describe('parseRecipePage', () => {
  it('reads schema.org data inside an @graph', () => {
    const r = parseRecipePage(ld({ '@graph': [{ '@type': 'WebPage' }, { ...RECIPE, '@type': ['Recipe', 'NewsArticle'] }] }), URL_)
    expect(r).toMatchObject({ title: 'Leek & Potato Soup', description: 'A cosy soup.', servings: 6, minutes: 75, meal: ['lunch'], citation: { name: 'Example Kitchen', url: URL_ } })
    expect(r.steps).toEqual(['Melt the butter.', 'Cook the leeks & stir.', 'Add the cream.'])
    expect(r.ingredients.slice(0, 3)).toMatchObject([
      { qty: 2, unit: 'tbsp', ingredientId: 'butter' },
      { qty: 3, unit: 'each', ingredientId: 'leeks', prep: 'sliced' },
      { qty: 0.5, unit: 'cup', ingredientId: 'heavy-cream' },
    ])
    expect(r.ingredients[3]).toMatchObject({ ingredientId: '', name: 'zzqx powder' })
  })
  it('reads steps given as one string, and JSON with raw line breaks', () => {
    const r = parseRecipePage(ld('{"@type":"Recipe","name":"Soup","recipeIngredient":["1 onion"],"recipeInstructions":"1. Chop the onion.\n2. Fry it."}'.replace('\n', '\\n').replace('"Soup"', '"So\nup"')), URL_)
    expect(r.title).toBe('So up')
    expect(r.steps).toEqual(['Chop the onion.', 'Fry it.'])
    expect(r.servings).toBe(4)
  })
  it('reads a recipe written into a blog post', () => {
    const r = parseRecipePage(`<title>Nettle Soup - My Blog</title><meta property="og:site_name" content="My Blog"><body><nav>Home</nav><article><h1>Nettle Soup</h1>
      <p>I went out last week and picked a big bag of nettles by the river.</p><p>2 tbsp olive oil<br>1 onion, diced<br>4 cups chicken stock<br>1 lb nettles</p>
      <p>Heat the oil in a large pot and soften the onion.</p><p>Add the stock and nettles and simmer for ten minutes.</p></article></body>`, URL_)
    expect(r.title).toBe('Nettle Soup')
    expect(r.ingredients).toHaveLength(4)
    expect(r.steps).toHaveLength(2)
  })
  it('returns null for a page without a recipe', () => {
    expect(parseRecipePage('<html><body><article><p>Just a story about the woods.</p></article></body></html>', URL_)).toBe(null)
    expect(parseRecipePage(ld({ '@type': 'Recipe', name: 'Empty' }), URL_)).toBe(null)
  })
})

describe('addresses', () => {
  it('accepts web addresses only', () => {
    expect(recipeUrl(' example.com/soup#top ')).toBe('https://example.com/soup')
    for (const bad of ['', 'leek soup', 'javascript:alert(1)', 'http://localhost:3000/x', 'http://192.168.0.1/', 'file:///etc/passwd']) expect(recipeUrl(bad)).toBe(null)
  })
  it('matches variants of one page', () => {
    expect(samePage('http://www.example.com/soup/?utm_source=x')).toBe(samePage('https://example.com/soup'))
    expect(samePage('https://example.com/?p=1')).not.toBe(samePage('https://example.com/?p=2'))
  })
})

describe('fetchRecipe', () => {
  const page = (body, status = 200) => new Response(body, { status })
  it('falls through to the next reader when one is blocked', async () => {
    const fetchFn = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(page('blocked', 403))
      .mockResolvedValueOnce(page(ld(RECIPE)))
    expect((await fetchRecipe(URL_, { fetchFn })).title).toBe('Leek & Potato Soup')
    expect(fetchFn).toHaveBeenCalledTimes(3)
  })
  it('says whether the page was read', async () => {
    await expect(fetchRecipe(URL_, { fetchFn: async () => page('x'.repeat(3000)) })).rejects.toMatchObject({ code: 'no-recipe' })
    await expect(fetchRecipe(URL_, { fetchFn: async () => page('', 500) })).rejects.toMatchObject({ code: 'unreachable' })
  })
})

// Laid out like a Tasty Recipes card, with the structure of a real morel pizza recipe.
const LINES = {
  'Fried shallots': ['3 shallots, sliced into rings', 'vegetable oil for frying (about 1 cup)', 'kosher salt'],
  'Morel cream sauce': ['3 oz dried morels', '3 tbsp butter', '1 garlic clove, smashed', '1 cup white wine', '2 cups heavy cream'],
  'Morel pizza': ['1 recipe <a href="/blog/pizza-dough/">artisan pizza dough</a> (2 dough balls)', 'morel cream sauce (full recipe above)', '8 oz fontina, grated', 'full batch of fried shallots'],
}
const STEPS = {
  'Fried shallots': ['Place shallots in a cold pan with the oil and heat.', 'Use a slotted spoon to lift them out.'],
  'Morel cream sauce': ['Soak the morels in hot water.', 'Melt butter and cook the morels.'],
  'Morel pizza': ['Stretch the dough.', 'Spread with sauce, top with fontina and bake.'],
}
const strip = (s) => s.replace(/<[^>]+>/g, '')
const H4 = (g) => `<h4>${g}</h4>`
const card = (schema, head = H4, extra = []) => `<html><body><h2>Ingredients</h2><p>You need morels and a few other things.</p>
<div class="tasty-recipes-ingredients"><h3>Ingredients</h3><div>${Object.entries(LINES).map(([g, l]) => `${head(g)}<ul>${l.map((x) => `<li><span class="c"><input type="checkbox"></span>${x}</li>`).join('')}</ul>`).join('')}</div></div>
<div class="tasty-recipes-instructions"><h3>Instructions</h3>${Object.entries(STEPS).map(([g, l]) => `${head(g)}<ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol>`).join('')}</div>
<div class="tasty-recipes-notes"><h3>Notes</h3><ul><li>Any cheese works.</li></ul></div>
${schema ? `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', name: 'Morel pizza with fontina', recipeIngredient: [...extra, ...Object.values(LINES).flat().map(strip)], recipeInstructions: Object.values(STEPS).flat().map((text) => ({ '@type': 'HowToStep', text })) })}</script>` : '<title>Morel pizza with fontina</title>'}</body></html>`

describe('recipes with components', () => {
  it.each([['with schema.org data', true], ['from the card alone', false]])('splits a recipe card %s', (_n, schema) => {
    const r = parseRecipePage(card(schema), URL_)
    expect(r.components.map((c) => [c.name, c.type])).toEqual([['Artisan pizza dough', 'dough'], ['Fried shallots', 'topping'], ['Morel cream sauce', 'sauce'], ['Morel pizza', 'assembly']])
    const [dough, shallots, sauce, pizza] = r.components
    expect(dough).toMatchObject({ link: 'https://www.example.com/blog/pizza-dough/', amount: 1 })
    expect(new Set(pizza.uses)).toEqual(new Set([dough.id, shallots.id, sauce.id]))
    expect(r.ingredients.filter((i) => i.comp === pizza.id).map((i) => i.original)).toEqual(['8 oz fontina, grated'])
    expect(r.ingredients.filter((i) => i.comp === sauce.id)).toHaveLength(5)
    expect(r.steps).toEqual(Object.values(STEPS).flat())
    expect(r.stepComps).toEqual([shallots, shallots, sauce, sauce, pizza, pizza].map((c) => c.id))
  })
  // withspice.com writes the names as plain lines
  it.each([['paragraphs', (g) => `<p>${g}</p>`], ['styled text', (g) => `<div><span class="x">${g}</span></div>`], ['bare lines', (g) => `${g}<br />`]])('splits a card whose group names are %s', (_n, head) => {
    for (const schema of [true, false]) {
      const r = parseRecipePage(card(schema, head), URL_)
      expect(r.components.map((c) => c.name)).toEqual(['Artisan pizza dough', 'Fried shallots', 'Morel cream sauce', 'Morel pizza'])
      expect(r.components.map((c) => r.stepComps.filter((s) => s === c.id).length)).toEqual([0, 2, 2, 2])
      expect(r.ingredients.some((i) => i.ingredientId === 'alfredo-sauce')).toBe(false)
    }
    expect(parseRecipePage(card(true, head, ['Fried shallots']), URL_).ingredients).toHaveLength(9)
  })
  it('does not take card controls for a group', () => {
    const r = parseRecipePage('<title>Pizza</title><div class="tasty-recipes-ingredients"><h3>Ingredients</h3><p>Scale</p><ul><li>8 oz mozzarella</li><li>1 tbsp olive oil</li><li>1 tsp salt</li></ul></div><div class="tasty-recipes-instructions"><h3>Instructions</h3><ol><li>Bake it.</li></ol></div>', URL_)
    expect(r.components).toEqual([])
  })
  it('uses headings inside the schema.org list and HowToSection names', () => {
    const r = parseRecipePage(ld({ '@type': 'Recipe', name: 'Tart', recipeIngredient: ['For the crust:', '1 cup flour', 'For the filling:', '2 eggs', '1 cup milk'],
      recipeInstructions: [{ '@type': 'HowToSection', name: 'Make the crust', itemListElement: [{ text: 'Mix it.' }] }, { '@type': 'HowToSection', name: 'Filling', itemListElement: [{ text: 'Whisk.' }] }] }), URL_)
    expect(r.components.map((c) => c.name)).toEqual(['Crust', 'Filling'])
    expect(r.stepComps).toEqual(['c1', 'c2'])
  })
  it('leaves recipes without parts alone', () => {
    const r = parseRecipePage(ld({ '@type': 'Recipe', name: 'Soup', recipeIngredient: ['1 onion', '2 cups water'], recipeInstructions: 'Boil.' }), URL_)
    expect(r.components).toEqual([])
    expect(r.ingredients[0].comp).toBe(undefined)
  })
})

describe('splitting stored recipes', () => {
  const stored = (lines, steps = [], title = 'Cake') => ({ title, citation: { name: 'X', url: URL_ }, steps, ingredients: lines.map((prep, i) => ({ ingredientId: `id${i}`, qty: i, unit: 'g', prep })) })
  it('uses the page and keeps the stored amounts and matches', () => {
    const lines = Object.values(LINES).flat().map(strip).filter((l) => !/full/.test(l))
    const r = splitStored(stored(lines, Object.values(STEPS).flat(), 'Morel pizza with fontina'), card(true, (g) => `<p>${g}</p>`))
    expect(r.components.map((c) => c.name)).toEqual(['Artisan pizza dough', 'Fried shallots', 'Morel cream sauce', 'Morel pizza'])
    expect(r.ingredients.map((i) => i.prep).sort()).toEqual([...lines].sort())
    expect(r.ingredients.find((i) => i.prep.startsWith('3 oz'))).toMatchObject({ ingredientId: 'id3', qty: 3 })
    expect(r.steps).toEqual(Object.values(STEPS).flat())
  })
  it('uses headings that were stored as ingredients, and drops them', () => {
    const r = splitStored(stored(['2 cups flour', '1 cup sugar', 'FROSTING:', '1 cup butter', '2 cups confectioners sugar']))
    expect(r.components.map((c) => c.name)).toEqual(['Main recipe', 'Frosting'])
    expect(r.ingredients.map((i) => i.ingredientId)).toEqual(['id0', 'id1', 'id3', 'id4'])
  })
  it('leaves other recipes alone', () => expect(splitStored(stored(['2 cups flour', '1 cup sugar', '1 cup butter']))).toBe(null))
})

describe('names and types of parts', () => {
  it('tidies headings', () => {
    const names = { 'To prepare the almond pur é e:': 'Almond purée', 'TOASTED BREAD CRUMBS (optional)': 'Toasted bread crumbs', 'For the sauce': 'Sauce', 'Serves 8–10': '', 'Fresh herbs of your choice, we used:': '', 'To serve': 'To serve', Optional: 'Optional', 'Pain à la crème': 'Pain à la crème' }
    for (const [from, to] of Object.entries(names)) expect(groupName(from), from).toBe(to)
  })
  it('guesses types', () => {
    const types = [['Béchamel', '', 'sauce'], ['Sun-dried tomato ketchup', '', 'sauce'], ['Irish soda bread', '', 'dough'], ['Toasted bread crumbs', '', 'topping'], ['Whipped cream', '', 'topping'],
      ['Butter Leaf and Spinach Salad', 'Crisp Butter Leaf Salad', 'side'], ['Spinach', 'Baked Eggs and Creamed Spinach', 'other'], ['Baked eggs', 'Baked Eggs and Creamed Spinach', 'assembly'],
      ['Pasta with butter tomato sauce', 'Pasta with 5 Ingredient Butter Tomato Sauce', 'assembly'], ['Morel pizza', 'Morel pizza with fontina', 'assembly']]
    for (const [name, title, type] of types) expect(guessType(name, title), name).toBe(type)
  })
})
