// Parser for the compact recipe text format used by the files in this folder.
//
//   ## id | Title | servings | minutes | meal,meal | style,style | Description
//   chef: Chef name                                       (optional)
//   citation: Source name | https://example.com/recipe   (optional)
//   rating: 4.8 | 1234                                    (optional: average stars | number of ratings)
//   - qty unit ingredient-id | preparation
//   > Step text
//
// Lines starting with `#` (single hash) and blank lines are ignored.
export function parseRecipes(text) {
  const recipes = []
  let cur = null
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
    } else if (line.startsWith('- ')) {
      const [main, ...prep] = line.slice(2).split('|')
      const [qty, unit, ingredientId] = main.trim().split(/\s+/)
      if (!ingredientId || !isFinite(Number(qty))) throw new Error(`Bad ingredient line in ${cur.id}: ${line}`)
      cur.ingredients.push({ ingredientId, qty: Number(qty), unit, prep: prep.join('|').trim() })
    } else if (line.startsWith('> ')) {
      cur.steps.push(line.slice(2).trim())
    } else {
      throw new Error(`Unrecognised line in ${cur.id}: ${line}`)
    }
  }
  return recipes
}
