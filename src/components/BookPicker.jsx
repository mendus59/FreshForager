import { useRef, useState } from 'react'
import { bookLabel, isIsbn, searchBooks } from '../lib/books.js'

// Asks which cookbook a recipe came from and looks it up on Open Library / Google Books.
export default function BookPicker({ book, onChange, page, onPageChange, required }) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)

  const search = async () => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setBusy(true)
    setError(null)
    try {
      const query = isIsbn(title) ? { isbn: title } : { title, author }
      setResults(await searchBooks(query, { signal: ctrl.signal }))
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message)
    } finally {
      if (abortRef.current === ctrl) setBusy(false)
    }
  }

  const useTyped = () => {
    onChange({ title: title.trim(), authors: author.trim() ? [author.trim()] : [], year: null, publisher: '', isbn: '', cover: '', url: '', source: '' })
    setResults(null)
  }

  if (book) {
    return (
      <section className="card book-card">
        <h2>Cookbook</h2>
        <div className="book-picked">
          {book.cover && <img src={book.cover} alt="" className="book-cover" onError={(e) => { e.currentTarget.hidden = true }} />}
          <div className="grow">
            <div><strong>{book.title}</strong></div>
            {book.authors?.length > 0 && <div className="small">by {book.authors.join(', ')}</div>}
            <div className="tiny muted">
              {[book.publisher, book.year, book.isbn && `ISBN ${book.isbn}`].filter(Boolean).join(' · ')}
            </div>
            {book.url && <a className="small" href={book.url} target="_blank" rel="noopener noreferrer">View on {book.source || 'the web'}</a>}
            <div className="book-page">
              <label className="small">Page <input type="text" inputMode="numeric" value={page} onChange={(e) => onPageChange(e.target.value)} size={5} /></label>
              <button type="button" className="link-button small" onClick={() => onChange(null)}>Change book</button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="card book-card">
      <h2>Cookbook{required ? '' : ' (optional)'}</h2>
      <p className="small muted">Which book is this recipe from? Search by title and author, or type the ISBN from the back cover.</p>
      <div className="book-search" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (title.trim() || author.trim()) search() } }}>
        <input placeholder="Book title or ISBN" aria-label="Book title or ISBN" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input placeholder="Author (optional)" aria-label="Author" value={author} onChange={(e) => setAuthor(e.target.value)} />
        <button type="button" className="button secondary" disabled={busy || (!title.trim() && !author.trim())} onClick={search}>{busy ? 'Searching…' : 'Find book'}</button>
      </div>
      {error && <p className="small error-text">{error}</p>}
      {results && (
        <div className="book-results">
          {results.length === 0 && <p className="small muted">No books found. Check the spelling, try fewer words, or use the title as typed.</p>}
          {results.map((b) => (
            <button type="button" key={b.url || bookLabel(b)} className="book-result" onClick={() => { onChange(b); setResults(null) }}>
              {b.cover ? <img src={b.cover} alt="" className="book-cover small-cover" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} /> : <span className="book-cover small-cover" />}
              <span>
                <strong>{b.title}</strong>
                <span className="small">{b.authors.length ? ` by ${b.authors.join(', ')}` : ''}</span>
                <span className="tiny muted"> {[b.year, b.publisher].filter(Boolean).join(' · ')}</span>
              </span>
            </button>
          ))}
          {title.trim() && <button type="button" className="link-button small" onClick={useTyped}>Not listed? Use "{title.trim()}" as typed</button>}
        </div>
      )}
    </section>
  )
}
