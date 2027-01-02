// Reads a recipe from a web page into an editor draft. Most recipe sites publish schema.org
// Recipe data (JSON-LD) for search engines, and that is what this reads; blog posts without it
// are read from the longest run of ingredient-like lines. A port of the extraction half of
// scripts/ingest/ingest.py, so a recipe added by link reads the same as an imported one.
import { buildParts, isGroupHeading } from './componentParse.js'
import { words } from './components.js'

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', frac13: '⅓', frac23: '⅔', frac18: '⅛', times: '×', bull: '•', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ntilde: 'ñ', ouml: 'ö', uuml: 'ü', auml: 'ä', iacute: 'í', oacute: 'ó', aacute: 'á', uacute: 'ú', icirc: 'î', ocirc: 'ô', reg: '®', trade: '™', copy: '©' }

function decode(s) {
  return s.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+\d*));/gi, (all, hex, dec, name) => {
    if (name) return ENTITIES[name] ?? ENTITIES[name.toLowerCase()] ?? all
    const code = hex ? parseInt(hex, 16) : Number(dec)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })
}

// Some sites escape twice ("&amp;frac12;"), so decode twice.
const clean = (s) => decode(decode(String(s ?? ''))).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim()
const list = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v])

// ---- the address ----

// A full http(s) URL from what the person typed, or null.
export function recipeUrl(input) {
  const s = (input || '').trim()
  if (!s || /\s/.test(s)) return null
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`)
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null
    if (!/\.[a-z][a-z\d-]+$/i.test(u.hostname)) return null // localhost, IP addresses
    u.hash = ''
    return u.href
  } catch {
    return null
  }
}

// The same page with or without https, www, tracking parameters or a final slash.
export function samePage(url) {
  try {
    const u = new URL(url)
    for (const k of [...u.searchParams.keys()]) if (/^(?:utm_|fbclid|gclid|mc_)/i.test(k)) u.searchParams.delete(k)
    return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search
  } catch {
    return ''
  }
}

const siteFromUrl = (url) => new URL(url).hostname.replace(/^www\./, '')

// ---- schema.org data ----

function findRecipe(node) {
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findRecipe(n)
      if (r) return r
    }
  } else if (node && typeof node === 'object') {
    if (list(node['@type']).some((t) => /(?:^|[/:])Recipe$/.test(t))) return node
    for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item']) {
      const r = findRecipe(node[k])
      if (r) return r
    }
  }
  return null
}

function jsonLdRecipe(html) {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const text = m[1].replace(/^\s*(?:<!--|\/\*<!\[CDATA\[\*\/|<!\[CDATA\[)|(?:-->|\/\*\]\]>\*\/|\]\]>)\s*$/g, '').trim()
    for (const attempt of [text, text.replace(/\p{Cc}/gu, ' ')]) {
      try {
        const r = findRecipe(JSON.parse(attempt))
        if (r) return r
        break
      } catch {
        // broken JSON: try again without raw line breaks, then the next block
      }
    }
  }
  return null
}

// Steps as { text, group }; a HowToSection's name is the group.
function stepsOf(x, group = '') {
  if (typeof x === 'string') {
    return decode(x).replace(/<\/(?:p|li|div)>|<br\s*\/?>/gi, '\n').split(/\n+/).map(clean)
      .map((s) => s.replace(/^(?:step\s*)?\d{1,2}\s*[.):]\s+/i, '')).filter((s) => s.length > 2).map((text) => ({ text, group }))
  }
  if (Array.isArray(x)) return x.flatMap((y) => stepsOf(y, group))
  if (x && typeof x === 'object') return x.itemListElement ? stepsOf(x.itemListElement, clean(x.name) || group) : stepsOf(x.text || x.name || '', group)
  return []
}

function isoMinutes(s) {
  const m = String(s || '').match(/^P(?:([\d.]+)D)?T?(?:([\d.]+)H)?(?:([\d.]+)M)?/i)
  return m ? Math.round(Number(m[1] || 0) * 1440 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : 0
}

function servingsOf(v) {
  const s = list(v).map(String)
  const text = s.find((x) => /\d/.test(x) && /serv|people|person/i.test(x)) || s.find((x) => /\d/.test(x)) || ''
  const n = Math.round(Number(text.match(/\d+(?:\.\d+)?/)?.[0]))
  return n > 0 && n < 100 ? n : 4
}

const MEALS = [
  ['dessert', /\b(?:desserts?|cakes?|cookies?|brownies?|pies?|tarts?|cobblers?|crisps?|puddings?|fudge|candy|cheesecakes?|cupcakes?|frosting|ice cream|sorbet|bars|mousse|donuts?|doughnuts?)\b/i],
  ['breakfast', /\b(?:breakfast|brunch|pancakes?|waffles?|french toast|oatmeal|granola|muffins?|scones?|omelet(?:te)?s?|frittatas?|quiche|crepes?|porridge)\b/i],
  ['appetizer', /\b(?:appeti[sz]ers?|starters?|snacks?|dips?|salsas?|bruschetta|crostini|hummus|guacamole|canap[eé]s?)\b/i],
  ['side', /\b(?:side dish(?:es)?|sides?|salads?|slaw|coleslaw|pilaf|stuffing|biscuits?|rolls?|breads?|cornbread|focaccia|sauces?|gravy|relish|pickles?|condiments?|jams?|chutney|vinaigrette)\b/i],
  ['lunch', /\b(?:lunch|sandwich(?:es)?|wraps?|burgers?|soups?|chowders?|quesadillas?|pizzas?)\b/i],
  ['dinner', /\b(?:dinner|supper|main(?: dish(?:es)?| course)?s?|entr[eé]es?)\b/i],
]
function mealOf(categories, title) {
  for (const text of [categories.join(' '), title]) for (const [meal, rx] of MEALS) if (rx.test(text)) return meal
  return 'dinner'
}

// ---- page text, for posts without recipe data ----

function metaTag(html, prop) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (new RegExp(`(?:property|name)\\s*=\\s*["']${prop}["']`, 'i').test(tag)) {
      const m = tag.match(/content\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
      if (m) return clean(m[1] ?? m[2])
    }
  }
  return ''
}

function pageTitle(html, site) {
  const t = metaTag(html, 'og:title') || clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]) || clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1])
  // drop " - Site name"
  const cut = t.match(/^(.+?)\s+[|–—-]\s+([^|–—]+)$/)
  return cut && site && cut[2].toLowerCase() === site.toLowerCase() ? cut[1] : t
}

function pageLines(html) {
  const at = [/<(?:div|section)[^>]+class="[^"]*\b(?:entry-content|post-content|article-content|post-body)\b/i, /<article\b/i, /<body\b/i]
    .map((rx) => html.search(rx)).find((i) => i >= 0) ?? 0
  return html.slice(at)
    .replace(/<(script|style|noscript|figure|nav|header|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .split(/<footer\b|<aside\b|class="[^"]*\b(?:sharedaddy|jp-relatedposts|comments-area|entry-footer|post-navigation)\b/i)[0]
    .replace(/\s+/g, ' ')
    .replace(/<br\s*\/?>|<\/(?:p|li|h[1-6]|div|tr|td|dd|dt|ul|ol)>/gi, '\n')
    .split('\n').map((l) => clean(l).replace(/^[•·*▪◦●▢□☐]\s*/, '')).filter(Boolean)
}

const QTY_START = /^(?:\d|[½⅓⅔¼¾⅛⅜⅝⅞]|(?:a|an|one|two|three|four|five|six|half|a few|several|handful|pinch|dash)\b)/i
const STEP_START = /^(?:add|mix|stir|whisk|combine|place|put|peel|cut|chop|slice|dice|warm|heat|bring|cook|bake|roast|fry|saut[eé]|simmer|boil|blanch|remove|transfer|serve|pour|toss|season|preheat|meanwhile|after|when|once|let|set|cover|drain|return|reduce|garnish|top|spread|fold|beat|blend|pur[eé]e|strain|soak|rinse|clean|trim|make|prepare|in a|in the|using|repeat|finish)\b/i
const NOT_INGREDIENT = /^(?:serves|yield|makes|prep|cook|total|step|directions?|instructions?|method|ingredients?|for the|notes?)\b/i

function ingredientLike(l) {
  if (l.length > 110 || l.split(' ').length > 16 || STEP_START.test(l) || NOT_INGREDIENT.test(l)) return false
  return QTY_START.test(l) || !/[.!?]["”]?$/.test(l)
}

function inlineRecipe(html) {
  const lines = pageLines(html)
  let best = null
  for (let i = 0; i < lines.length; i++) {
    if (!ingredientLike(lines[i])) continue
    const run = []
    let j = i
    for (; j < lines.length; j++) {
      if (isGroupHeading(lines[j]) || ingredientLike(lines[j])) run.push(lines[j])
      else break
    }
    // leading lines without an amount are usually the title or a heading
    while (run.length && !QTY_START.test(run[0]) && !isGroupHeading(run[0])) run.shift()
    const measured = run.filter((l) => QTY_START.test(l)).length
    const method = []
    for (const l of lines.slice(j, j + 30)) {
      if (/^(?:method|directions?|instructions?|preparation|steps?)\s*:?$/i.test(l)) continue
      if (l.length < 25 || !/[.!)]$/.test(l)) {
        if (method.length) break
        continue
      }
      method.push(l)
    }
    if (run.length >= 4 && measured >= Math.max(3, run.length / 2) && method.length && run.length > (best?.run.length || 0)) best = { run, method }
    i = j
  }
  if (!best) return null
  const yieldText = lines.join(' ').match(/\b(?:serves|servings?:?|yield:?|makes)\s*(?:about\s*)?(\d+)/i)
  return { recipeIngredient: best.run, recipeInstructions: best.method, recipeYield: yieldText?.[1] }
}

// ---- headings in the recipe card ----
//
// schema.org has no place for ingredient groups ("Dough", "Sauce"), but recipe cards show them
// as headings. So the card's HTML is read as a run of headings and list items, and the groups
// are matched back to the schema.org lines.

const CARD_ING = /class="[^"]*\b(?:tasty-recipes-ingredients|wprm-recipe-ingredients-container|mv-create-ingredients|(?:mm-recipes-)?structured-ingredients|recipe-ingredients?|ingredients?-list)\b/gi
const CARD_STEPS = /class="[^"]*\b(?:tasty-recipes-instructions|wprm-recipe-instructions-container|mv-create-instructions|recipe-instructions?|recipe-directions?|recipe-method)\b/i
const CARD_END = /class="[^"]*\b(?:tasty-recipes-(?:notes|nutrition|equipment|other-details|entry-footer)|wprm-recipe-(?:notes|nutrition|video)-?\w*|mv-create-(?:notes|nutrition|products)|comments-area|entry-footer)\b|<footer\b/i
const HEAD = (rx) => new RegExp(`<(h[1-6]|p|strong|b|div|span)\\b[^>]*>(?:\\s|<(?:strong|b|span|em)\\b[^>]*>)*(?:${rx})\\s*:?\\s*<`, 'gi')
const firstAt = (html, from, ...rxs) => {
  const found = rxs.map((rx) => html.slice(from).search(rx)).filter((i) => i >= 0)
  return found.length ? from + Math.min(...found) : -1
}

// Many cards write a group's name as a plain line above its list, with no heading or bold.
// The last short line before a list is that name.
const BEFORE_LIST = /(^|<\/(?:li|ul|ol|h[1-6])>)((?:(?!<\/?(?:li|ul|ol|h[1-6])\b)[\s\S])*)(?=<(?:ul|ol)\b)/gi
const NOT_GROUP = /\d|[.!?,;]$|^(?:scale|units?|us\b|metric|copy|print|pin|cook mode|prevent|servings?|yield|check|select|click|tap)/i
function markGroupLines(src) {
  return src.replace(BEFORE_LIST, (all, before, gap) => {
    const line = gap.replace(/<br\s*\/?>|<\/(?:p|div|section|header|td|tr)>/gi, '\n').split('\n').map(clean).filter(Boolean).pop()
    if (!line || line.length > 50 || line.split(' ').length > 7 || NOT_GROUP.test(line)) return all
    return `${before}<h4>${line.replace(/</g, '&lt;')}</h4>`
  })
}

// Headings and items in one stretch of HTML: [{ text, group, href }]
function cardItems(html, tags, pageUrl) {
  const src = markGroupLines(html.replace(/<(script|style|noscript|svg|button|label|input)\b[^>]*>(?:[\s\S]*?<\/\1>)?/gi, (m, tag) => (/^(?:label)$/i.test(tag) ? m.replace(/<\/?label\b[^>]*>/gi, ' ') : ' '))
    .replace(/<(\w+)\b[^>]*class="[^"]*(?:group-name|group-header|list-heading|ingredient-heading|subheading)[^"]*"[^>]*>([\s\S]*?)<\/\1>/gi, '<h4>$2</h4>'))
  const out = []
  let group = ''
  for (const m of src.matchAll(new RegExp(`<(h[2-6]|p|li|dt|strong|b)\\b[^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi'))) {
    const tag = m[1].toLowerCase()
    const text = clean(m[2]).replace(/^[•·*▪◦●▢□☐]\s*/, '')
    if (!text) continue
    const bold = /^(?:strong|b)$/.test(tag) || /^\s*<(strong|b)\b[^>]*>[^<]*<\/\1>\s*:?\s*$/i.test(m[2])
    if (/^h/.test(tag) || tag === 'dt' || isGroupHeading(text) || (bold && tag !== 'li' && text.length < 60 && !/[.!]$/.test(text))) {
      group = text.length < 70 ? text : ''
      continue
    }
    if (!tags.includes(tag)) continue
    let href = m[2].match(/<a\b[^>]*href\s*=\s*["']([^"']+)["']/i)?.[1] || ''
    try {
      href = href ? new URL(decode(href), pageUrl).href : ''
    } catch {
      href = ''
    }
    out.push({ text, group, ...(/^https?:/.test(href) ? { href } : {}) })
  }
  return out
}

// For each text, the card item it came from (or null), each item used once.
function align(texts, items) {
  const bags = items.map((i) => new Set(words(i.text)))
  const used = new Set()
  return texts.map((t) => {
    const w = [...new Set(words(t))]
    let best = -1, bestScore = 0.6
    bags.forEach((b, i) => {
      if (used.has(i) || !w.length) return
      const both = w.filter((x) => b.has(x)).length
      const score = both / w.length + both / Math.max(b.size, 1) / 10
      if (score > bestScore) { best = i; bestScore = score }
    })
    if (best < 0) return null
    used.add(best)
    return items[best]
  })
}

// The recipe card's ingredient lines and steps with their headings.
function readCard(html, pageUrl, known) {
  const starts = [...html.matchAll(CARD_ING), ...html.matchAll(HEAD('ingredients?'))].map((m) => m.index)
  const stepHead = HEAD('instructions?|directions?|method|preparation|steps')
  let best = null
  for (const at of [...new Set(starts)].sort((a, b) => a - b).slice(0, 20)) {
    const mid = firstAt(html, at + 10, CARD_STEPS, stepHead)
    const stop = (from) => firstAt(html, from + 10, CARD_END, HEAD("notes?|nutrition[^<]*|equipment|did you make[^<]*|comments?|video|tips[^<]*"))
    const ingEnd = mid > 0 ? mid : stop(at) > 0 ? stop(at) : html.length
    const lines = cardItems(html.slice(at, ingEnd), ['li'], pageUrl)
    const score = known.length ? align(known, lines).filter(Boolean).length : lines.length
    if (!score || (best && score <= best.score)) continue
    const end = mid > 0 && stop(mid) > 0 ? stop(mid) : html.length
    const part = mid > 0 ? html.slice(mid, end) : ''
    best = { score, lines, steps: cardItems(part, /<li\b/i.test(part) ? ['li'] : ['p'], pageUrl) }
  }
  return best
}

// Some sites also list the group names among the schema.org ingredients or steps.
const isCardGroup = (text, items) => {
  const t = text.toLowerCase().replace(/:$/, '')
  return !!items && items.some((i) => i.group.toLowerCase().replace(/:$/, '') === t) && !items.some((i) => i.text.toLowerCase() === t)
}

// schema.org ingredient lines with the card's headings. Headings that a site puts in the
// schema.org list itself ("For the sauce:") work too.
function groupedLines(texts, card) {
  let group = ''
  const own = []
  for (const t of texts) {
    if (isCardGroup(t, card?.lines)) continue // the card's own headings place the lines
    if (isGroupHeading(t)) group = t
    else own.push({ text: t, group })
  }
  if (!card) return own
  const found = align(own.map((l) => l.text), card.lines)
  const enough = found.filter(Boolean).length >= own.length * 0.8
  return own.map((l, i) => {
    const near = found[i] || found.slice(0, i).reverse().find(Boolean)
    return { ...l, group: l.group || (enough ? near?.group || '' : ''), ...(found[i]?.href ? { href: found[i].href } : {}) }
  })
}

// ---- page -> draft ----

// { title, description, servings, minutes, meal, ingredients, steps, citation } plus the
// component fields from components.js when the recipe has parts, or null when
// the page has no recipe this can read.
export function parseRecipePage(html, url) {
  const data = jsonLdRecipe(html)
  const usable = data && list(data.recipeIngredient || data.ingredients).some((x) => clean(x))
  const known = usable ? list(data.recipeIngredient || data.ingredients).flatMap((x) => String(x).split(/\n+/)).map(clean).filter((l) => /[a-z]/i.test(l)) : []
  const card = readCard(html, url, known)
  const r = usable ? data : card?.lines.length >= 3 && card.steps.length ? { ...data } : inlineRecipe(html)
  if (!r) return null
  const site = metaTag(html, 'og:site_name') || clean(list(r.publisher)[0]?.name) || siteFromUrl(url)
  const title = clean(r.name || r.headline) || pageTitle(html, site)
  const lines = known.length ? groupedLines(known, card) : r.recipeIngredient ? groupedLines(r.recipeIngredient, null) : card.lines
  let steps = stepsOf(r.recipeInstructions)
  if (card) steps = steps.filter((s) => !isCardGroup(s.text, card.steps))
  if (!steps.length && card) steps = card.steps
  else if (card && !steps.some((s) => s.group)) {
    const found = align(steps.map((s) => s.text), card.steps)
    if (found.filter(Boolean).length >= steps.length * 0.8) steps = steps.map((s, i) => ({ ...s, group: (found[i] || found.slice(0, i).reverse().find(Boolean))?.group || '' }))
  }
  const parts = buildParts({ title, lines, steps })
  if (!parts.ingredients.length) return null
  const description = clean(r.description) || metaTag(html, 'og:description')
  return {
    title,
    description: description.length > 300 ? description.slice(0, 300).replace(/\s+\S*$/, '') + '…' : description,
    servings: servingsOf(r.recipeYield || r.yield),
    minutes: isoMinutes(r.totalTime) || isoMinutes(r.prepTime) + isoMinutes(r.cookTime),
    meal: [mealOf(list(r.recipeCategory).map(clean), title)],
    ...parts,
    citation: { name: site, url },
  }
}

// Finds the components of a recipe that is already stored: { ingredients: [{ …, prep: the line
// as published }], steps }. With the source page's HTML its headings are used; without, only
// headings and wording in the stored lines. Amounts and catalog matches don't change. Returns
// the component fields, or null when the recipe is one piece.
export function splitStored(recipe, html = '') {
  const texts = recipe.ingredients.map((i) => i.prep || '')
  if (texts.filter(Boolean).length < 3) return null
  const url = recipe.citation?.url || 'https://unknown.invalid/'
  const card = html ? readCard(html, url, texts) : null
  const data = html ? jsonLdRecipe(html) : null
  const schema = data ? list(data.recipeIngredient || data.ingredients).flatMap((x) => String(x).split(/\n+/)).map(clean).filter(Boolean) : []
  const left = recipe.ingredients.map((row, i) => ({ row, text: texts[i] }))
  // headings in the schema.org list may have been dropped when the recipe was stored
  const headed = schema.some(isGroupHeading) ? { lines: groupedLines(schema, null) } : null
  const lines = groupedLines(texts, headed || card).map((l) => {
    const at = left.findIndex((x) => x.text === l.text)
    return { ...l, row: left.splice(at, 1)[0].row }
  })
  let steps = recipe.steps.map((text) => ({ text, group: '' }))
  if (html && steps.length) {
    for (const source of [stepsOf(data?.recipeInstructions), card?.steps || []]) {
      if (!source.some((s) => s.group)) continue
      const found = align(recipe.steps, source)
      if (found.filter(Boolean).length < steps.length * 0.8) continue
      steps = steps.map((s, i) => ({ ...s, group: (found[i] || found.slice(0, i).reverse().find(Boolean))?.group || '' }))
      break
    }
  }
  const parts = buildParts({ title: recipe.title, lines, steps })
  const filled = parts.components.filter((c) => parts.ingredients.some((i) => i.comp === c.id))
  return filled.length > 1 ? parts : null
}

// ---- fetching ----

// Browsers can't read another site's pages unless it allows that, and recipe sites rarely do.
// So after a direct try, the page is read through a public page reader, which is sent the
// address only.
const READERS = [
  { url: (u) => u, timeout: 8000 },
  { url: (u) => `https://r.jina.ai/${u}`, headers: { 'X-Return-Format': 'html' }, timeout: 40000 },
  { url: (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`, timeout: 25000 },
]

// Resolves to a draft. Rejects with an Error whose `code` is 'no-recipe' (the page was read but
// has no recipe) or 'unreachable'.
export async function fetchRecipe(url, { signal, fetchFn = fetch } = {}) {
  let read = false
  for (const reader of READERS) {
    signal?.throwIfAborted()
    try {
      const timeout = AbortSignal.timeout(reader.timeout)
      const res = await fetchFn(reader.url(url), {
        headers: reader.headers,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
      if (!res.ok) continue
      const html = await res.text()
      const draft = parseRecipePage(html, url)
      if (draft) return draft
      if (html.length > 2000) read = true // shorter is a block or error page
    } catch {
      // blocked, offline or timed out: try the next reader
    }
  }
  signal?.throwIfAborted()
  const e = new Error(read ? 'No recipe found on that page.' : "That page couldn't be read.")
  e.code = read ? 'no-recipe' : 'unreachable'
  throw e
}
