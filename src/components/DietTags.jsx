import { DIET_BY_ID, ingredientTags } from '../lib/diets.js'
import { placeholderLabel } from '../lib/components.js'

// `open`: components that aren't filled in yet, shown as "Any dough".
export default function DietTags({ tags, highlight = [], max, open = [] }) {
  const shown = max ? tags.slice(0, max) : tags
  return (
    <div className="tags">
      {shown.map((t) => (
        <span key={t} className={`tag ${highlight.includes(t) ? 'tag-hl' : ''}`} title={DIET_BY_ID[t]?.desc}>{DIET_BY_ID[t]?.label || t}</span>
      ))}
      {max && tags.length > max && <span className="tag tag-more">+{tags.length - max}</span>}
      {open.map((c) => (
        <span key={c.id} className="tag tag-open" title={`Placeholder: the ${c.name.toLowerCase()} isn't filled in yet, so it doesn't affect the diet tags or nutrition.`}>{placeholderLabel(c)}</span>
      ))}
    </div>
  )
}

// The tags of one component; nothing when it has no ingredients of its own.
export function ComponentTags({ comp, rows }) {
  const own = rows.filter((r) => r.comp === comp.id && r.ingredientId)
  if (own.length) return <DietTags tags={ingredientTags(own)} />
  return comp.link ? <DietTags tags={[]} open={[comp]} /> : null
}
