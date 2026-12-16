// Turns a printed ingredient line ("2 (15 ounce) cans black beans, rinsed") into
// { qty, unit, name, prep, ingredientId }. A port of scripts/ingest/lineparse.py and
// mapper.py, sharing their rules.txt and names.txt so scanned and imported recipes map
// ingredients the same way.
import RULES_TXT from '../../scripts/ingest/rules.txt?raw'
import NAMES_TXT from '../../scripts/ingest/names.txt?raw'
import { INGREDIENTS } from '../data/ingredients.js'

const FRAC = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875, '⅕': 0.2, '⅖': 0.4, '⅗': 0.6, '⅘': 0.8, '⅙': 1 / 6, '⅚': 5 / 6 }
const FR = '¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚'
const NUM = `(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?(?:\\s*[${FR}])?|[${FR}])`
const QTY_RE = new RegExp(`^\\s*(${NUM})(?:\\s*(?:-|–|to|or)\\s*(${NUM}))?\\s*`, 'i')
export const STARTS_QTY = new RegExp(`^\\s*[\\d${FR}]`)

function num(s) {
  s = s.trim()
  let m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3])
  m = s.match(/^(\d+)\/(\d+)$/)
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : 0
  let total = 0
  const d = s.match(/^\d+(?:\.\d+)?/)
  if (d) total += Number(d[0])
  for (const ch of s) if (FRAC[ch]) total += FRAC[ch]
  return total
}

// Unit words -> [app unit, multiplier]. Pounds and ounces become grams, like the importer.
const UNITS = [
  ['cups?|c\\.', 'cup', 1], ['[Tt]ablespoons?|[Tt]bsps?|[Tt]bs|T', 'tbsp', 1, true], ['[Tt]easpoons?|[Tt]sps?|t', 'tsp', 1, true],
  ['pounds?|lbs?\\.?', 'g', 453.6], ['fluid ounces?|fl\\.? ?oz\\.?', 'ml', 29.57], ['ounces?|oz\\.?', 'g', 28.35],
  ['quarts?|qts?\\.?', 'ml', 946], ['pints?|pts?\\.?', 'ml', 473], ['gallons?|gal\\.?', 'ml', 3785],
  ['liters?|litres?|l', 'ml', 1000], ['milliliters?|millilitres?|ml', 'ml', 1], ['kilograms?|kg', 'g', 1000],
  ['grams?|g', 'g', 1], ['pinch(?:es)?|dash(?:es)?|sprinkles?', 'pinch', 1], ['drops?', 'pinch', 0.25],
  ['cloves?', 'clove', 1], ['slices?', 'slice', 1], ['fillets?|filets?', 'fillet', 1],
  ['heads?', 'head', 1], ['bunch(?:es)?', 'bunch', 1],
  ['sprigs?|stalks?|stems?|leaves|leaf|ribs?|sticks?|pieces?|links?|ears?|strips?|sheets?|wedges?|squares?|spears?|whole', 'each', 1],
].map(([p, unit, mult, caseSensitive]) => [new RegExp(`^(?:${p})(?![a-z])\\.?\\s*`, caseSensitive ? '' : 'i'), unit, mult])

const PKG_WORDS = 'cans?|packages?|pkgs?|jars?|boxe?s?|bags?|containers?|bottles?|envelopes?|packets?|cartons?|tubes?|pouche?s?|tubs?|blocks?|bars?|loa(?:f|ves)|rolls?|sticks?|tins?|sheets?'
const PACKAGE = new RegExp(`^\\(\\s*(${NUM})[\\s-]*(ounce|oz|pound|lb|fluid ounce|fl oz|gram|g|ml|milliliter|count|inch)s?\\.?\\s*\\)\\s*(${PKG_WORDS})?\\b\\s*`, 'i')
const SIZE_WORDS = '(?:extra[- ]large|extra[- ]small|large|medium|small|jumbo|big|whole|heaping|level|generous|scant|rounded|good|thick|thin|heaped)'
const NO_NUMBER_UNIT = /^(?:a\s+)?(?:pinch(?:es)?|dash(?:es)?|splash|handful|knob|sprinkle|drizzle)\s+(?:of\s+)?/i
const ONLY_DESCRIPTORS = /^(?:(?:young|fresh|dried|strong|mild|tender|small|large|medium|a few|few|good|ripe|wild|chopped|whole|raw|cooked|frozen|firm|soft|baby|tiny|older|new|very)\s*)+$/i
const PREP_ONLY = /^(?:(?:peeled|cored|seeded|pitted|chopped|diced|sliced|cubed|halved|quartered|trimmed|stemmed|hulled|shredded|grated|minced|cooked|mashed|crushed|thinly|finely|coarsely|roughly|and|or|skinned|deveined|rinsed|drained|packed|loosely|lightly|firmly|cut|into|bite-size|bite-sized|pieces|fresh|frozen|thawed)[ ,]*)+/i

function parseQty(s) {
  const m = s.match(QTY_RE)
  if (!m) return [null, s]
  let q = num(m[1])
  if (m[2]) q = (q + num(m[2])) / 2
  return [q, s.slice(m[0].length)]
}

function parseItemRaw(text) {
  let [head, ...rest0] = text.split(', ')
  let prep = rest0.join(', ')
  head = head.trim()
  if (head.includes(' - ')) {
    const i = head.indexOf(' - ')
    const extra = head.slice(i + 3)
    head = head.slice(0, i)
    prep = extra + (prep ? ', ' + prep : '')
  }
  let [qty, rest] = parseQty(head)
  if (qty === null) return [null, null, head, prep]
  let m = rest.match(/^(cans?|packages?|jars?|boxe?s?|bags?|containers?|bottles?|envelopes?|packets?|cartons?)\s+(\(.*?\))\s*/i)
  if (m && PACKAGE.test(`${m[2]} ${m[1]} `)) rest = `${m[2]} ${m[1]} ${rest.slice(m[0].length)}`
  m = rest.match(PACKAGE)
  if (m) {
    const size = num(m[1])
    const u = m[2].toLowerCase()
    rest = rest.slice(m[0].length)
    if (u === 'count' || u === 'inch') return [qty, 'each', rest, prep]
    const mult = { ounce: 28.35, oz: 28.35, pound: 453.6, lb: 453.6, 'fluid ounce': 29.57, 'fl oz': 29.57, gram: 1, g: 1, ml: 1, milliliter: 1 }[u]
    const unit = ['fluid ounce', 'fl oz', 'ml', 'milliliter'].includes(u) ? 'ml' : 'g'
    return [Math.round(qty * size * mult * 10) / 10, unit, rest, prep]
  }
  const sizeRx = new RegExp(`^${SIZE_WORDS}\\s+`, 'i')
  rest = rest.replace(sizeRx, '').replace(sizeRx, '')
  for (const [rx, unit, mult] of UNITS) {
    const um = rest.match(rx)
    if (um && rest.slice(um[0].length).trim()) {
      rest = rest.slice(um[0].length).replace(/^of\s+/, '')
      return [Math.round(qty * mult * 1000) / 1000, unit, rest, prep]
    }
  }
  m = rest.match(/^(cans?|packages?|jars?|boxe?s?|bags?|containers?|bottles?|envelopes?|packets?|cartons?)\s+/i)
  if (m) return [qty, 'pkg:' + m[1].toLowerCase().replace(/s$/, ''), rest.slice(m[0].length), prep]
  return [qty, 'each', rest, prep]
}

export function parseItem(text) {
  if (NO_NUMBER_UNIT.test(text) && !STARTS_QTY.test(text)) text = '1 ' + text.replace(/^a\s+/i, '')
  const [q, u, name, prep] = parseItemRaw(text)
  if (prep && ONLY_DESCRIPTORS.test(name.trim())) {
    const i = prep.indexOf(', ')
    const first = i < 0 ? prep : prep.slice(0, i)
    return [q, u, name.trim() + ' ' + first, i < 0 ? '' : prep.slice(i + 2)]
  }
  if (prep && PREP_ONLY.test(name.trim() + ' ') && (name.trim() + ' ').replace(PREP_ONLY, '') === '') {
    const tail = prep.replace(PREP_ONLY, '').trim()
    if (tail) return [q, u, tail, name + ', ' + prep]
  }
  return [q, u, name, prep]
}

const BRAND = /[\w'’&.-]+(?:\s+[\w'’&.-]+){0,3}[®™]\s*/gu

function normalizeInner(n, brands) {
  n = n.replace(/\(.*?\)/g, ' ').replace(/\(.*$/, ' ')
  if (brands) n = n.replace(BRAND, ' ')
  n = n.replace(/[®™]/g, '')
  n = n.replace(/\b(?:such as|like)\b.*$/, '')
  n = n.replace(/\b(?:to taste|as needed|or (?:more|less|to taste|as needed).*|for (?:frying|garnish|serving|dusting|brushing|greasing|decoration|topping|drizzling).*|optional|divided|plus more.*|if desired|or desired.*)\b/g, ' ')
  n = n.replace(new RegExp(`^\\s*(?:${SIZE_WORDS}\\s+)+`), '')
  n = n.replace(/[^a-z0-9&' -]/g, ' ')
  n = n.replace(/(?:\s+(?:finely|thinly|roughly|coarsely|chopped|diced|minced|sliced|peeled|grated|shredded|crushed|halved|quartered|cubed|torn|trimmed|cleaned|rinsed|drained|julienned|separated))+\s*$/, '')
  return n.replace(/\s+/g, ' ').replace(/^[ \-']+|[ \-']+$/g, '')
}

// Ingredient name -> lookup key: lower case, no brands, parentheses or sizes.
export function normalize(name) {
  const n = (name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return normalizeInner(n, true) || normalizeInner(n, false)
}

// ---- mapping names to catalog ids (mapper.py) ----

function loadPairs(text) {
  const out = []
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#') || !line.includes(' = ')) continue
    const i = line.lastIndexOf(' = ')
    out.push([line.slice(0, i).trim(), line.slice(i + 3).trim()])
  }
  return out
}

function topLevelSplit(rx) {
  const parts = []
  let depth = 0, cur = '', esc = false
  for (const ch of rx) {
    if (esc) { cur += ch; esc = false; continue }
    if (ch === '\\') esc = true
    else if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    else if (ch === '|' && depth === 0) { parts.push(cur); cur = ''; continue }
    cur += ch
  }
  parts.push(cur)
  return parts
}

function pluralVariants(n) {
  const out = [n]
  if (n.endsWith('ies')) out.push(n.slice(0, -3) + 'y')
  if (n.endsWith('oes')) out.push(n.slice(0, -2))
  if (n.endsWith('es')) out.push(n.slice(0, -2))
  if (n.endsWith('s') && !n.endsWith('ss')) out.push(n.slice(0, -1))
  else {
    out.push(n + 's', n + 'es')
    if (n.endsWith('y')) out.push(n.slice(0, -1) + 'ies')
  }
  return out
}

const DESCRIPTORS = '(?:fresh|freshly|chopped|minced|diced|sliced|grated|shredded|crushed|cubed|cooked|uncooked|raw|boneless|skinless|bone-in|skin-on|peeled|pitted|seeded|frozen|thawed|canned|organic|ripe|firm|soft|softened|melted|cold|warm|hot|chilled|packed|lightly|firmly|finely|coarsely|thinly|roughly|loosely|unsalted|salted|plain|pure|light|lean|extra|natural|homemade|prepared|store-bought|good-quality|quality|high-quality|ready-to-use|refrigerated|fat-free|low-fat|reduced-fat|nonfat|non-fat|low-sodium|reduced-sodium|sodium-free|no-salt-added|unsweetened|sweetened|baby|young|mini|miniature|jumbo|large|medium|small|whole|halved|quartered|trimmed|cleaned|dry|dried|drained|rinsed|toasted|roasted|blanched|beaten|room-temperature|day-old|leftover|crisp|fine|coarse|thick-cut|thick|thin|center-cut|bite-size|bite-sized|kosher|wild|free-range|pasture-raised|grass-fed|medium-size|very|nice|good|regular|old-fashioned|instant|local|seasonal|assorted|mixed|chunky|smooth|creamy|crunchy|heaping|level|julienned|matchstick|spiralized|bottled|jarred|store|bought|premium|imported|domestic|italian-style|mexican-style|greek-style|asian-style|gluten-free|vegan|vegetarian|dairy-free|sugar-free|keto|low-carb|whole-grain|whole-wheat-style)'
const DESC_LEAD = new RegExp(`^${DESCRIPTORS}[ ,]+`)
const DESC_MID = new RegExp(`\\b(?:and|or|&)\\s+${DESCRIPTORS}\\s+`, 'g')

const GENERIC_HEADS = new Set(`butter milk cream pepper peppers oil sauce cheese juice powder seasoning mix soup water extract chips
crumbs paste syrup vinegar wine leaves seeds nuts meat steak broth stock spice spices salt sugar flour rice beans noodles pasta
filling dressing glaze jelly jam preserves bread rolls dough crust shells starch base concentrate liqueur greens sprouts
mustard ketchup roast chops ribs loin sausage cake tea coffee yogurt honey candy cereal bits chip flakes pie fillets fillet
halves pieces chunks cubes steaks breasts breast thighs thigh wings legs leg tenders strips slices links patties florets
tips spears hearts stalks ribs sprigs heads bunch cloves bulbs wedges rings rounds sticks squares bars balls chunks`.split(/\s+/))

let mapper = null

function buildMapper() {
  const ids = new Set(INGREDIENTS.map((i) => i.id))
  const names = new Map()
  for (const i of INGREDIENTS) {
    const n = i.name.toLowerCase()
    if (!names.has(n)) names.set(n, i.id)
    const bare = n.replace(/\s*\(.*\)/, '').trim()
    if (!names.has(bare)) names.set(bare, i.id)
  }
  const exact = new Map(loadPairs(NAMES_TXT).map(([k, v]) => [k.toLowerCase(), v]))
  const rules = []
  for (const [k, v] of loadPairs(RULES_TXT)) {
    const alts = topLevelSplit(k).sort((a, b) => b.length - a.length).join('|')
    try {
      rules.push([new RegExp(`(?<![a-z])(?:${alts})(?![a-z])`, 'g'), v])
    } catch {
      // a pattern JavaScript can't read; the importer still uses it
    }
  }
  return { ids, names, exact, rules, cache: new Map() }
}

function direct(m, n) {
  for (const c of pluralVariants(n)) {
    if (m.exact.has(c)) return m.exact.get(c)
    if (m.ids.has(c.replace(/ /g, '-'))) return c.replace(/ /g, '-')
    if (m.names.has(c)) return m.names.get(c)
  }
  return null
}

function byRules(m, n) {
  let best = null, bestLen = 0
  for (const [rx, target] of m.rules) {
    rx.lastIndex = 0
    for (const hit of n.matchAll(rx)) {
      if (hit[0].length > bestLen) { best = target; bestLen = hit[0].length }
    }
  }
  return best
}

// Catalog id for a normalized ingredient name, 'skip' for non-food, or null.
export function mapName(n) {
  if (!mapper) mapper = buildMapper()
  const m = mapper
  n = (n || '').trim()
  if (!n) return null
  if (m.cache.has(n)) return m.cache.get(n)
  const lookup = (s) => direct(m, s) || byRules(m, s)
  let r = direct(m, n)
  if (!r && n.includes(' or ')) r = mapName(n.split(/\s+or\s+/)[0])
  if (!r) r = byRules(m, n)
  if (!r) {
    const sing = n.split(' ').map((w) => (w.endsWith('s') && !w.endsWith('ss') ? pluralVariants(w)[1] : w)).join(' ')
    if (sing !== n) r = lookup(sing)
  }
  if (!r) {
    let stripped = n
    for (let k = 0; k < 5 && !r; k++) {
      const s2 = stripped.replace(DESC_LEAD, '').replace(DESC_MID, '').trim()
      if (s2 === stripped) break
      stripped = s2
      r = lookup(stripped)
    }
  }
  if (!r && !n.includes(' or ') && !n.includes(' and ')) {
    const words = n.split(' ')
    for (let i = 1; i < words.length && !r; i++) {
      const tail = words.slice(i).join(' ')
      if (GENERIC_HEADS.has(tail)) continue
      r = direct(m, tail)
    }
  }
  if (!r && (n.includes(' or ') || n.includes(' and '))) {
    const first = n.split(/\s+(?:or|and|&)\s+/)[0]
    if (first !== n) r = mapName(first)
  }
  m.cache.set(n, r)
  return r
}

const APP_UNITS = new Set(['g', 'ml', 'tsp', 'tbsp', 'cup', 'each', 'clove', 'slice', 'bunch', 'pinch', 'head', 'fillet'])
const SEASONINGS = new Set(['salt', 'black-pepper', 'cayenne', 'chili-flakes', 'nutmeg', 'paprika'])

// One printed ingredient line -> an editor row. `ingredientId` is '' when nothing matched.
export function parseIngredientLine(line) {
  const text = line.replace(/^[•·*▪◦●\-–]\s*/, '').replace(/\s+/g, ' ').trim()
  const [qty, unit, name, prep] = parseItem(text)
  const id = mapName(normalize(name))
  const ingredientId = id && id !== 'skip' ? id : ''
  let u = unit || 'each'
  if (u === 'pkg:can') u = 'can'
  else if (!APP_UNITS.has(u)) u = 'each'
  let q = qty
  if (q === null) {
    q = 1
    u = SEASONINGS.has(ingredientId) ? 'pinch' : 'each'
  }
  return { qty: q, unit: u, ingredientId, prep: (prep || '').trim(), name: name.trim(), original: text, skip: id === 'skip' }
}
