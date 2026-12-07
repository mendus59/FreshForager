import { MONTHS } from '../lib/season.js'

export default function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker" role="group" aria-label="Month">
      <button type="button" className="icon-button" onClick={() => onChange(((month + 10) % 12) + 1)} aria-label="Previous month">‹</button>
      <select value={month} onChange={(e) => onChange(Number(e.target.value))}>
        {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
      </select>
      <button type="button" className="icon-button" onClick={() => onChange((month % 12) + 1)} aria-label="Next month">›</button>
    </div>
  )
}
