import { DIET_BY_ID } from '../lib/diets.js'

export default function DietTags({ tags, highlight = [], max }) {
  const shown = max ? tags.slice(0, max) : tags
  return (
    <div className="tags">
      {shown.map((t) => (
        <span key={t} className={`tag ${highlight.includes(t) ? 'tag-hl' : ''}`} title={DIET_BY_ID[t]?.desc}>{DIET_BY_ID[t]?.label || t}</span>
      ))}
      {max && tags.length > max && <span className="tag tag-more">+{tags.length - max}</span>}
    </div>
  )
}
