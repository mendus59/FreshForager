// Components are the separate parts of one recipe: a pizza's dough, sauce and toppings.
//
// A recipe with components has
//   components: [{ id, name, type, uses?, link?, amount?, citation? }]
//   ingredients[i].comp   the component that ingredient belongs to
//   stepComps[i]          the component steps[i] belongs to
// `uses` lists components the recipe calls for by name inside this one ("full batch of fried
// shallots"); `link` is a separate recipe page for a component that isn't written out.
// Recipes without `components` are one undivided recipe.
//
// A component saved on its own is stored like a recipe with kind: 'component'.

export const COMPONENT_TYPES = ['dough', 'sauce', 'filling', 'topping', 'dressing', 'marinade', 'seasoning', 'frosting', 'main', 'side', 'assembly', 'other']

const TYPE_RULES = [
  ['assembly', /\b(?:assembl\w*|to serve|serving|to finish|putting it together)\b/i],
  ['frosting', /\b(?:frosting|icing|glaze|buttercream|ganache)\b/i],
  ['dressing', /\b(?:dressing|vinaigrette)\b/i],
  ['marinade', /\b(?:marinade|brine)\b/i],
  ['dough', /\b(?:dough|crust|pastry|batter|pasta|noodles?|biscuits?|(?:soda |flat)?bread(?! ?crumbs?)|brioche|base|cake|sponge|shells?|tortillas?)\b/i],
  ['sauce', /\b(?:sauces?|gravy|pesto|salsa|aioli|alioli|mayo\w*|chutney|syrup|coulis|(?<!\b(?:ice|whipped) )cream(?! cheese)|ragu|jus|dips?|tzatziki|chimichurri|hummus|ketchup|b[ée]chamel|hollandaise|anglaise|mojo|compote|yogh?urt|butter(?! (?:leaf|lettuce|beans?)))\b/i],
  ['seasoning', /\b(?:seasoning|spice|rub|spices)\b/i],
  ['filling', /\b(?:filling|stuffing|custard)\b/i],
  ['topping', /\b(?:toppings?|garnish\w*|crumbs?|crumble|streusel|croutons?|crispy|fried|pickled|candied|toasted|slaw|relish|whipped cream|chantilly)\b/i],
  ['side', /\b(?:rice|salad|potatoes|vegetables|greens)\b/i],
  ['main', /\b(?:chicken|beef|pork|lamb|salmon|fish|shrimp|steak|meatballs?|tofu|turkey|mushrooms?|patties|burgers?)\b/i],
]
const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'with', 'for', 'to', 'in', 'on', 'or', 'from'])

export const words = (s) => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
  .filter((w) => w && !STOP.has(w)).map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))

export function guessType(name, title = '') {
  for (const [type, rx] of TYPE_RULES.slice(0, 1)) if (rx.test(name)) return type
  // "Morel pizza" inside "Morel pizza with fontina": where the parts come together
  const w = words(name)
  const within = (x) => w.length > 0 && w.every((y) => words(x).includes(y))
  const dish = title.split(/,|\s(?:with|and|&|in|on|from)\s/i)[0]
  const ruled = TYPE_RULES.some(([, rx]) => rx.test(name))
  if (within(title) && (/\swith\s/i.test(name) || (!ruled && (within(dish) || words(title).every((x) => w.includes(x)))))) return 'assembly'
  return TYPE_RULES.find(([, rx]) => rx.test(name))?.[0] || 'other'
}

// ---- skipping and replacing ----

const bare = ({ ingredientId, qty, unit, prep }) => ({ ingredientId, qty, unit, prep: prep || '' })

// A saved component or a whole recipe as something another recipe can use. It is a copy, so
// editing the original later doesn't change recipes and meal plans that already use it.
export function asReplacement(c) {
  return { sourceId: c.id, name: c.title, type: c.type || guessType(c.title), ingredients: c.ingredients.map(bare), steps: c.steps || [], citation: c.citation || null }
}

// The recipe with changes made to its components. changes: { [componentId]: { skip: true } |
// { replace: asReplacement(...), amount } }. Ingredient rows get a stable `key`.
export function applyParts(recipe, changes = {}) {
  const comps = recipe.components || []
  if (!comps.length || !comps.some((c) => changes[c.id])) return recipe
  const skipped = new Set(comps.filter((c) => changes[c.id]?.skip).map((c) => c.id))
  const components = comps.filter((c) => !skipped.has(c.id)).map((c) => {
    const uses = (c.uses || []).filter((id) => !skipped.has(id))
    const rep = changes[c.id]?.replace
    return rep ? { id: c.id, name: rep.name, type: rep.type, uses, citation: rep.citation, replaced: true } : { ...c, uses }
  })
  const ingredients = []
  for (const c of comps) {
    const rep = changes[c.id]?.replace
    if (skipped.has(c.id)) continue
    if (rep) {
      const amount = Number(changes[c.id].amount) || 1
      rep.ingredients.forEach((r, i) => ingredients.push({ ...r, qty: r.qty * amount, comp: c.id, key: `${c.id}_${i}` }))
    } else {
      recipe.ingredients.forEach((r, i) => { if (r.comp === c.id) ingredients.push({ ...r, key: i }) })
    }
  }
  const steps = [], stepComps = []
  for (const c of comps) {
    if (skipped.has(c.id)) continue
    const rep = changes[c.id]?.replace
    const own = rep ? rep.steps : recipe.steps.filter((_, i) => recipe.stepComps?.[i] === c.id)
    for (const s of own) {
      steps.push(s)
      stepComps.push(c.id)
    }
  }
  return { ...recipe, components, ingredients, steps, stepComps }
}

// Does a step talk about a component? Used to flag steps to check after a change.
export function mentions(step, component) {
  const w = words(component.name)
  return w.length > 0 && words(step).includes(w[w.length - 1])
}

// ---- placeholders ----

// Components the recipe needs but that aren't filled in, such as a dough that is only linked:
// any dough would do. rows: the recipe's ingredient rows.
export const placeholders = (components = [], rows = []) => components.filter((c) => c.link && !rows.some((r) => r.comp === c.id && r.ingredientId))

// "Any dough"
export const placeholderLabel = (c) => `Any ${(['other', 'main', 'assembly'].includes(c.type || 'other') && c.name ? c.name : c.type || 'component').toLowerCase()}`
