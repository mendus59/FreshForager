// Splits OCR text from a cookbook page into a recipe draft: title, servings, minutes,
// ingredient lines and method steps. Cookbook layouts vary, so this is a best guess
// that the person reviews in the editor before saving.
import { STARTS_QTY } from './ingredientParse.js'
import { buildParts, isGroupHeading } from './componentParse.js'

const ING_HEAD = /^(?:ingredients?|you(?:'|’)?ll need|you will need|what you need|for the [a-z ]+:?)\s*:?$/i
const STEP_HEAD = /^(?:method|directions?|instructions?|preparation|to make|steps?|how to make(?: it)?)\s*:?$/i
const SERVES = /\b(?:serves|servings?|makes|yield|yields|feeds)\s*:?\s*(?:about\s+)?(\d+)(?:\s*(?:-|–|to)\s*(\d+))?/i
const TIME_PART = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/gi
const TIME_LINE = /\b(?:total|prep(?:aration)?|cook(?:ing)?|active|ready in|takes?)\b[^\n]*?\d+\s*(?:hours?|hrs?|minutes?|mins?)/i
const STEP_NUM = /^(?:[Ss]tep\s*)?(\d{1,2})\s*[.):]\s+|^(\d{1,2})\s+(?=[A-Z][a-z])/
// a quantity word that OCR often misreads: "l cup", "I tbsp", "Y2 cup"
const OCR_QTY = /^(?:[lI|]|Y2|%)\s+(?=(?:cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|ounces?|lb|pounds?|g|kg|ml|large|medium|small|clove)\b)/

function fixOcr(line) {
  return line
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/(\d)\s*\/\s*(\d)/g, '$1/$2')
    .replace(/\b1\s?1\/2\b/g, '1 1/2')
    .replace(OCR_QTY, (m) => (m.startsWith('Y2') || m.startsWith('%') ? '1/2 ' : '1 '))
    .replace(/\s+/g, ' ')
    .trim()
}

function minutesFrom(text) {
  const line = text.split('\n').find((l) => TIME_LINE.test(l))
  if (!line) return 0
  // prefer the total time if given, otherwise add up the parts
  const total = line.match(/total[^\d]*([^\n]*)/i)
  const src = total ? total[1] : line
  let mins = 0
  for (const m of src.matchAll(TIME_PART)) mins += /^h/i.test(m[2]) ? Number(m[1]) * 60 : Number(m[1])
  return Math.round(mins)
}

function looksLikeIngredient(line) {
  if (STARTS_QTY.test(line) && line.length < 90 && !/^(?:[Ss]tep\s*)?\d{1,2}\s*[.):]\s/.test(line)) return true
  if (/^[•·*▪◦●\-–]\s*\S/.test(line) && line.length < 90) return true
  return /^(?:a\s+)?(?:pinch|dash|handful|splash|knob|sprig|bunch)\s+(?:of\s+)?\w/i.test(line) || /\bto taste\b/i.test(line) && line.length < 60
}

function isTitleCandidate(line) {
  return line.length >= 3 && line.length <= 70 && !SERVES.test(line) && !TIME_LINE.test(line) && !STARTS_QTY.test(line)
    && !ING_HEAD.test(line) && !STEP_HEAD.test(line) && !/[.!?]$/.test(line) && /[a-z]/i.test(line) && line.split(' ').length <= 10
}

function titleCase(s) {
  if (s !== s.toUpperCase()) return s
  const small = new Set(['a', 'an', 'and', 'the', 'of', 'with', 'in', 'on', 'for', 'or', 'to'])
  return s.toLowerCase().split(' ').map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')
}

// Joins wrapped lines into steps: a numbered line or a blank line starts a new step;
// with neither, each line ending a sentence closes a step.
function buildSteps(lines) {
  const blocks = []
  let cur = ''
  const numbered = lines.some((l) => STEP_NUM.test(l))
  for (const raw of lines) {
    if (!raw) {
      if (cur) blocks.push(cur)
      cur = ''
      continue
    }
    const m = raw.match(STEP_NUM)
    const line = m ? raw.slice(m[0].length) : raw
    if (m && cur) {
      blocks.push(cur)
      cur = ''
    }
    cur = cur ? (cur.endsWith('-') ? cur.slice(0, -1) + line : cur + ' ' + line) : line
    if (!numbered && /[.!]$/.test(line) && cur.length > 140) {
      blocks.push(cur)
      cur = ''
    }
  }
  if (cur) blocks.push(cur)
  return blocks.map((s) => s.trim()).filter((s) => s.length > 2)
}

export function parseRecipeText(text) {
  const rawLines = (text || '').split(/\r?\n/).map(fixOcr)
  const servingsMatch = rawLines.join('\n').match(SERVES)
  const servings = servingsMatch ? (servingsMatch[2] ? Math.round((Number(servingsMatch[1]) + Number(servingsMatch[2])) / 2) : Number(servingsMatch[1])) : 4
  const minutes = minutesFrom(rawLines.join('\n'))

  const ingIdx = rawLines.findIndex((l) => ING_HEAD.test(l))
  const stepIdx = rawLines.findIndex((l, i) => i > ingIdx && STEP_HEAD.test(l))
  const firstIng = rawLines.findIndex((l) => l && looksLikeIngredient(l))
  const headerEnd = [ingIdx, firstIng].filter((i) => i >= 0).reduce((a, b) => Math.min(a, b), rawLines.length)

  const header = rawLines.slice(0, headerEnd).filter(Boolean)
  const titleLine = header.find(isTitleCandidate) || ''
  const description = header
    .filter((l) => l !== titleLine && !SERVES.test(l) && !TIME_LINE.test(l) && l.length > 25)
    .join(' ')
    .slice(0, 300)

  const ingredientLines = []
  const stepLines = []
  // headings such as "For the sauce:" split a recipe into parts
  let group = ''
  const groups = []
  const start = ingIdx >= 0 ? (isGroupHeading(rawLines[ingIdx]) ? ingIdx : ingIdx + 1) : headerEnd
  let inSteps = false
  for (let i = start; i < rawLines.length; i++) {
    const l = rawLines[i]
    if (i === stepIdx) { inSteps = true; continue }
    if (!inSteps && isGroupHeading(l)) { group = l; continue }
    if (ING_HEAD.test(l) && !inSteps) continue
    if (!inSteps && stepIdx < 0 && l && !looksLikeIngredient(l)) {
      const prev = ingredientLines[ingredientLines.length - 1]
      // a wrapped ingredient line continues in lower case: "2 cups chopped" / "fresh parsley"
      if (prev && /^[a-z(]/.test(l) && l.length < 50) {
        ingredientLines[ingredientLines.length - 1] = prev + ' ' + l
        continue
      }
      if (l.length > 40 || STEP_NUM.test(l)) inSteps = true
    }
    if (inSteps) {
      if (!SERVES.test(l) || l.length > 40) stepLines.push(l)
      continue
    }
    if (!l) continue
    if (!looksLikeIngredient(l) && ingredientLines.length && /^[a-z(]/.test(l)) {
      ingredientLines[ingredientLines.length - 1] += ' ' + l
    } else if (!SERVES.test(l) && !TIME_LINE.test(l)) {
      ingredientLines.push(l)
      groups[ingredientLines.length - 1] = group
    }
  }

  const sections = [{ group: '', lines: [] }]
  for (const l of stepLines) {
    if (isGroupHeading(l)) sections.push({ group: l, lines: [] })
    else sections[sections.length - 1].lines.push(l)
  }
  const title = titleCase(titleLine)
  return {
    title,
    description,
    servings: servings > 0 && servings < 100 ? servings : 4,
    minutes,
    ...buildParts({
      title,
      lines: ingredientLines.map((text, i) => ({ text, group: groups[i] })),
      steps: sections.flatMap((s) => buildSteps(s.lines).map((text) => ({ text, group: s.group }))),
    }),
  }
}
