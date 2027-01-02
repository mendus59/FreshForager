// Finds the components of a recipe that is being read from a web page, pasted text or a scan.
// Kept apart from components.js so the ingredient rules load only when a recipe is read.
import { guessType, words } from './components.js'
import { parseIngredientLine } from './ingredientParse.js'

// "For the Sauce:" -> "Sauce"
export function groupName(s) {
  const n = (s || '').replace(/[*†]+/g, '').replace(/\s+/g, ' ').trim().replace(/[:：]\s*$/, '')
    .replace(/(\p{L}) ([éèêç]) (\p{L})/gu, '$1$2$3') // "pur é e", from a page's odd markup
    .replace(/\s*\(?\boptional\)\s*$/i, '')
    .replace(/^(?:(?:to )?make|(?:to )?prepare|for)\s+(?:the\s+)?/i, '').replace(/\s+ingredients$/i, '').replace(/^ingredients\s+for\s+(?:the\s+)?/i, '').trim()
  // headings about the whole list, not a part
  if (/^(?:serves|makes|yields?)\b.*\d|\b(?:we used|such as|including)$/i.test(n)) return ''
  if (/^(?:ingredients?|instructions?|directions?|method|steps?|preparation|equipment|notes?|you(?:'|’)?ll need|what you need|us customary|metric)$/i.test(n)) return ''
  const plain = n === n.toUpperCase() ? n.toLowerCase() : n
  return plain.charAt(0).toUpperCase() + plain.slice(1)
}

// A line in an ingredient list that is a heading: "For the sauce:", "Dough:".
export function isGroupHeading(line) {
  const l = (line || '').trim()
  if (!l || l.length > 50 || /\d/.test(l)) return false
  return /[:：]$/.test(l) || /^for (?:the )?[a-z][a-z &-]+$/i.test(l)
}

// How much two names overlap, 0 to 1.
function similarity(a, b) {
  const x = new Set(words(a)), y = new Set(words(b))
  if (!x.size || !y.size) return 0
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size)
}

const REF_WORD = /\b(?:recipes?|batch(?:es)?|from above|above|below|(?:see|from) (?:note|recipe))\b/i
const REF_FILLER = new Set(['recipe', 'batch', 'full', 'all', 'above', 'below', 'see', 'half', 'whole', 'entire', 'homemade', 'prepared', 'reserved', 'cooled', 'warm', 'remaining', 'one', 'note'])

// The component that a line in another component refers to, or null.
function referenceTo(line, own, comps) {
  const w = words(line.replace(/\(.*?\)/g, ' ')).filter((x) => !REF_FILLER.has(x) && !/^\d+$/.test(x))
  if (!w.length) return null
  const called = REF_WORD.test(line)
  const counted = /^\s*[\d¼½¾⅓⅔⅛]/.test(line)
  return comps.find((c) => {
    if (c === own) return false
    const name = words(c.name)
    if (!name.length) return false
    const same = name.every((x) => w.includes(x)) && w.length <= name.length + (called ? 1 : 0)
    const short = called && w.every((x) => name.includes(x)) // "1 batch sauce" for "Morel cream sauce"
    return (same && (called || !counted)) || short
  }) || null
}

// "1 recipe artisan pizza dough (2 balls)": a whole other recipe used as an ingredient.
function otherRecipe(line) {
  const m = line.match(/^\s*(?:(\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔]|an?|one|half(?: an?)?)\s+)?(?:full\s+)?(?:recipes?|batch(?:es)?)\s+(?:of\s+|for\s+)?(?:(?:my|the|our|this)\s+)?([a-z][^,(]{2,60})/i)
  if (!m) return null
  const q = (m[1] || '1').toLowerCase()
  const amount = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }[q]
    ?? (q.startsWith('half') ? 0.5 : q.includes('/') ? Number(q.split('/')[0]) / Number(q.split('/')[1]) : Number(q) || 1)
  return { name: groupName(m[2].replace(/\s+for\s.*$/i, '').trim()), amount: amount > 0 && amount <= 20 ? amount : 1 }
}

// With no headings, "2 tbsp butter, for the sauce" can still hint at the parts.
const FOR_PART = /(?:,|\(|\bfor)\s*(?:for\s+)?the\s+([a-z]+(?:\s[a-z]+)?)\s*\)?\s*$/i
function guessGroups(lines) {
  const found = lines.map((l) => {
    const m = l.text.match(FOR_PART)
    return m && !/^(?:pan|grill|dish|top|table|bowl|skillet|work|baking|tin|garnish|side|water|same)\b/i.test(m[1]) ? groupName(m[1]) : ''
  })
  const counts = {}
  for (const f of found) if (f) counts[f] = (counts[f] || 0) + 1
  const keep = Object.keys(counts).filter((k) => counts[k] >= 2)
  if (!keep.length) return null
  return lines.map((l, i) => ({ ...l, group: keep.includes(found[i]) ? found[i] : '' }))
}

// Steps without headings: from the start, give steps to a component while they only mention
// that component's ingredients. The first step that mixes parts, and all after it, belong to
// the last component, so the order of the steps never changes.
function inferSteps(steps, comps, rows) {
  const last = comps[comps.length - 1]
  const keys = new Map(comps.map((c) => [c, new Set()]))
  for (const r of rows) for (const w of words(r.name)) if (w.length > 2) keys.get(comps.find((c) => c.id === r.comp))?.add(w)
  const out = []
  const order = []
  let open = true
  for (const s of steps) {
    let pick = null
    if (open) {
      const w = new Set(words(s.text))
      const hits = comps.map((c) => [...keys.get(c)].filter((k) => w.has(k) && !comps.some((o) => o !== c && keys.get(o).has(k))).length)
      const hitComps = comps.filter((_, i) => hits[i] > 0)
      if (hitComps.length === 1) pick = hitComps[0]
      else if (!hitComps.length) pick = comps.find((c) => c.name && words(c.name).length && words(c.name).every((x) => w.has(x))) || order[order.length - 1] || null
      if (!pick || pick === last || (order.includes(pick) && order[order.length - 1] !== pick)) {
        open = false
        pick = null
      } else if (!order.includes(pick)) order.push(pick)
    }
    out.push((pick || last).id)
  }
  return { stepComps: out, order }
}

// Turns grouped lines into the recipe fields described at the top of this file.
// lines: [{ text, group?, href?, row? }]; steps: [{ text, group? }]. `row` is an ingredient row
// that is already matched to the catalog (a stored recipe); it is kept as it is.
export function buildParts({ title = '', lines, steps }) {
  let guessed = false
  let list = lines.map((l) => ({ ...l, group: groupName(l.group) }))
  if (!list.some((l) => l.group)) {
    const g = guessGroups(list)
    if (g) {
      list = g
      guessed = true
    }
  }
  const comps = []
  const byName = new Map()
  const add = (name, extra = {}) => {
    const c = { id: `c${comps.length + 1}`, name, type: guessType(name, title), ...extra }
    comps.push(c)
    byName.set(name.toLowerCase(), c)
    return c
  }
  for (const l of list) {
    if (!byName.has(l.group.toLowerCase())) add(l.group)
    l.comp = byName.get(l.group.toLowerCase())
  }

  const outside = []
  const rows = []
  for (const l of list) {
    const ref = comps.length > 1 ? referenceTo(l.text, l.comp, comps) : null
    if (ref) {
      l.comp.uses = [...new Set([...(l.comp.uses || []), ref.id])]
      continue
    }
    const other = otherRecipe(l.text)
    if (other?.name) {
      const c = { id: `x${outside.length + 1}`, name: other.name, type: guessType(other.name), amount: other.amount, ...(l.href ? { link: l.href } : {}) }
      outside.push(c)
      l.comp.uses = [...(l.comp.uses || []), c.id]
      if (l.row) { // stored recipes already count the closest catalog match, e.g. a pie crust
        const { link, amount: _a, ...kept } = c
        Object.assign(outside, { [outside.length - 1]: { ...kept, ...(link ? { citation: { name: c.name, url: link } } : {}) } })
        rows.push({ ...l.row, name: c.name, comp: c.id })
      }
      continue
    }
    const row = l.row ? { ...l.row, name: parseIngredientLine(l.text).name } : parseIngredientLine(l.text)
    if (!row.skip) rows.push({ ...row, comp: l.comp.id })
  }
  let all = [...outside, ...comps]

  const texts = steps.map((s) => s.text)
  if (all.length < 2) return { components: [], ingredients: rows.map(({ comp: _c, ...r }) => r), steps: texts, stepComps: [] }

  let stepComps
  const stepGroups = steps.map((s) => groupName(s.group))
  if (stepGroups.some(Boolean)) {
    const match = new Map()
    for (const g of new Set(stepGroups)) {
      if (!g) continue
      const best = all.map((c) => [c, c.name.toLowerCase() === g.toLowerCase() ? 2 : similarity(c.name, g)]).sort((a, b) => b[1] - a[1])[0]
      if (best[1] >= 0.5 && ![...match.values()].includes(best[0])) match.set(g, best[0])
      else {
        const c = { id: `s${match.size + 1}`, name: g, type: guessType(g, title) }
        all.push(c)
        match.set(g, c)
      }
    }
    const unnamed = all.find((c) => !c.name) || all[all.length - 1]
    stepComps = stepGroups.map((g) => (match.get(g) || unnamed).id)
    const at = (c) => stepComps.indexOf(c.id)
    // parts in the order they are made; parts without steps keep their place at the front
    all = [...all.filter((c) => at(c) < 0), ...all.filter((c) => at(c) >= 0).sort((a, b) => at(a) - at(b))]
  } else {
    const inferred = inferSteps(steps, comps.length > 1 ? comps : all, rows)
    stepComps = inferred.stepComps
    const lead = inferred.order
    all = [...all.filter((c) => outside.includes(c)), ...lead, ...comps.filter((c) => !lead.includes(c))]
  }
  // an ingredient list that opens without a heading is the dish itself
  for (const c of all) if (!c.name) Object.assign(c, { name: outside.length && comps.length === 1 ? 'Everything else' : 'Main recipe', type: 'assembly' })
  const sorted = all.flatMap((c) => texts.map((t, i) => [t, stepComps[i]]).filter(([, id]) => id === c.id))
  return {
    components: all,
    ingredients: all.flatMap((c) => rows.filter((r) => r.comp === c.id)),
    steps: sorted.map(([t]) => t),
    stepComps: sorted.map(([, id]) => id),
    ...(guessed ? { partsGuessed: true } : {}),
  }
}
