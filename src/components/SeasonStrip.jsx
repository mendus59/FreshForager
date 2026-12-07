const LETTERS = 'JFMAMJJASOND'

export default function SeasonStrip({ months, current }) {
  return (
    <div className="season-strip" aria-label="Months in season">
      {LETTERS.split('').map((l, i) => (
        <span key={i} className={`${months.includes(i + 1) ? 'on' : ''} ${current === i + 1 ? 'now' : ''}`}>{l}</span>
      ))}
    </div>
  )
}
