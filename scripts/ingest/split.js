// Splits stored recipes into components (dough, sauce, toppings), with the same code the app
// uses for recipes added from a link. Built and run by split.py:
//
//   node split.mjs JOBS.json
//
// JOBS.json: { files: [recipe file, …], pages: { recipe url: path of its HTML }, offline: [recipe url, …] }
// Recipes with a page are split by the page's headings; the `offline` ones
// only if their own stored lines name the parts. Recipes already split are left alone. Prints
// { split: [url, …], checked: n }.
import { readFileSync, writeFileSync } from 'node:fs'
import { parseRecipes, partLines } from '../../src/data/recipes/parse.js'
import { splitStored } from '../../src/lib/webRecipe.js'

const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const offline = new Set(jobs.offline)
const split = []
let checked = 0
for (const file of jobs.files) {
  const blocks = readFileSync(file, 'utf8').split(/^(?=## )/m)
  let changed = false
  for (let i = 0; i < blocks.length; i++) {
    if (!blocks[i].startsWith('## ') || /^@ /m.test(blocks[i])) continue
    const [recipe] = parseRecipes(blocks[i])
    const url = recipe.citation?.url || ''
    const page = jobs.pages[url]
    if (!page && !offline.has(url)) continue
    checked++
    let parts = null
    try {
      parts = splitStored(recipe, page ? readFileSync(page, 'utf8') : '')
    } catch (e) {
      console.error(`  ! ${url}: ${e.message}`)
    }
    if (!parts) continue
    const head = blocks[i].split('\n').filter((l) => /^(?:## |chef:|citation:|rating:)/.test(l))
    blocks[i] = [...head, ...partLines(parts), '', ''].join('\n')
    split.push(url)
    changed = true
  }
  if (changed) writeFileSync(file, blocks.join('').replace(/\n+$/, '\n\n'))
}
console.log(JSON.stringify({ split, checked }))
