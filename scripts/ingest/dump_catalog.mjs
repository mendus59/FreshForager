// Prints the ingredient catalog as JSON for the ingest script:
// [id, name, {unit: grams}, flags, staple, category, kcal per 100 g] per ingredient.
import { INGREDIENTS } from '../../src/data/ingredients.js'

console.log(JSON.stringify(INGREDIENTS.map((i) => [i.id, i.name, i.units || {}, i.flags || [], !!i.staple, i.cat, i.nutrition?.kcal ?? null])))
