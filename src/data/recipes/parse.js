// Parser for the compact recipe text format used by the files in this folder.
//
//   ## id | Title | servings | minutes | meal,meal | style,style | Description
//   chef: Chef name                                       (optional)
//   citation: Source name | https://example.com/recipe   (optional)
//   rating: 4.8 | 1234                                    (optional: average stars | number of ratings)
//   - qty unit ingredient-id | preparation
//   > Step text
//   @ c1 | Name | type | uses=c2,c3 | cite=Source name=https://…   (optional)
//
// An `@` line starts a component (see lib/components.js): the ingredients and steps after it
// belong to it.
//
// Lines starting with `#` (single hash) and blank lines are ignored.
export function parseRecipes(text) {
  const recipes = []
  let cur = null
  let comp = null
  const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean)
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('## ')) {
      const [id, title, servings, minutes, meal, styles, ...desc] = line.slice(3).split('|').map((x) => x.trim())
      cur = {
        id, title, description: desc.join('|'), servings: Number(servings), minutes: Number(minutes),
        meal: list(meal), styles: list(styles), ingredients: [], steps: [], source: 'seed',
      }
      recipes.push(cur)
      comp = null
    } else if (line.startsWith('#')) {
      continue
    } else if (!cur) {
      throw new Error(`Recipe line before any header: ${line}`)
    } else if (line.startsWith('chef:')) {
      cur.chef = line.slice(5).trim()
    } else if (line.startsWith('citation:')) {
      const [name, url] = line.slice(9).split('|').map((x) => x.trim())
      cur.citation = { name, url: url || '' }
    } else if (line.startsWith('rating:')) {
      const [value, count] = line.slice(7).split('|').map((x) => Number(x.trim()))
      cur.rating = { value, count: count || 0 }
    } else if (line.startsWith('@ ')) {
      const [id, name, type, ...extra] = line.slice(2).split('|').map((x) => x.trim())
      comp = { id, name, type }
      for (const x of extra) {
        if (x.startsWith('uses=')) comp.uses = list(x.slice(5))
        const cite = x.match(/^cite=(.*?)=(https?:.*)$/)
        if (cite) comp.citation = { name: cite[1], url: cite[2] }
      }
      cur.components = [...(cur.components || []), comp]
      cur.stepComps = cur.stepComps || []
    } else if (line.startsWith('- ')) {
      const [main, ...prep] = line.slice(2).split('|')
      const [qty, unit, ingredientId] = main.trim().split(/\s+/)
      if (!ingredientId || !isFinite(Number(qty))) throw new Error(`Bad ingredient line in ${cur.id}: ${line}`)
      cur.ingredients.push({ ingredientId, qty: Number(qty), unit, prep: prep.join('|').trim(), ...(comp ? { comp: comp.id } : {}) })
    } else if (line.startsWith('> ')) {
      cur.steps.push(line.slice(2).trim())
      if (comp) cur.stepComps.push(comp.id)
    } else {
      throw new Error(`Unrecognised line in ${cur.id}: ${line}`)
    }
  }
  return recipes
}

// The `@`, `-` and `>` lines of a recipe with components.
export function partLines(r) {
  const one = (s) => String(s).replace(/[|\s]+/g, ' ').trim()
  return r.components.flatMap((c) => [
    ['@ ' + c.id, one(c.name), c.type, ...(c.uses?.length ? ['uses=' + c.uses.join(',')] : []), ...(c.citation?.url ? [`cite=${one(c.citation.name).replace(/=/g, ' ')}=${c.citation.url}`] : [])].join(' | '),
    ...r.ingredients.filter((i) => i.comp === c.id).map((i) => `- ${i.qty} ${i.unit} ${i.ingredientId} | ${i.prep}`),
    ...r.steps.filter((_, i) => r.stepComps[i] === c.id).map((s) => `> ${s}`),
  ])
}

// Adds the components listed in house-parts.txt (see its header) to the house recipes.
export function withHouseParts(recipes, text) {
  const nums = (s) => (s || '').trim().split(/\s+/).filter(Boolean).map(Number)
  const parts = Object.fromEntries(text.split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => {
    const at = l.indexOf('=')
    return [l.slice(0, at).trim(), l.slice(at + 1).split(';').map((p) => {
      const [, name, type, ings, steps] = p.match(/^\s*(.*?),\s*(\S+?):\s*([\d\s]*)\/\s*([\d\s]*)$/)
      return { name, type, ings: nums(ings), steps: nums(steps) }
    })]
  }))
  return recipes.map((r) => {
    const p = parts[r.id]
    if (!p) return r
    const id = (i) => `c${i + 1}`
    return {
      ...r,
      components: p.map((c, i) => ({ id: id(i), name: c.name, type: c.type, ...(c.type === 'assembly' && i ? { uses: p.slice(0, i).map((_, j) => id(j)) } : {}) })),
      ingredients: p.flatMap((c, i) => c.ings.map((n) => ({ ...r.ingredients[n], comp: id(i) }))),
      steps: p.flatMap((c) => c.steps.map((n) => r.steps[n])),
      stepComps: p.flatMap((c, i) => c.steps.map(() => id(i))),
    }
  })
}
