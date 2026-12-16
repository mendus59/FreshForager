// Looks up a cookbook by title, author or ISBN. Open Library first (free, no key),
// then Google Books if Open Library has nothing. Both allow browser requests.

const OL_FIELDS = 'key,title,subtitle,author_name,first_publish_year,isbn,cover_i,publisher'

function cleanIsbn(s) {
  return (s || '').replace(/[^0-9Xx]/g, '').toUpperCase()
}

export function isIsbn(s) {
  const d = cleanIsbn(s)
  return d.length === 10 || d.length === 13
}

function pickIsbn(list) {
  const all = (list || []).map(cleanIsbn)
  return all.find((x) => x.length === 13) || all.find((x) => x.length === 10) || ''
}

function fromOpenLibrary(doc) {
  const isbn = pickIsbn(doc.isbn)
  return {
    title: doc.subtitle ? `${doc.title}: ${doc.subtitle}` : doc.title,
    authors: doc.author_name || [],
    year: doc.first_publish_year || null,
    publisher: doc.publisher?.[0] || '',
    isbn,
    cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false` : '',
    url: `https://openlibrary.org${doc.key}`,
    source: 'Open Library',
  }
}

function fromGoogle(item) {
  const v = item.volumeInfo || {}
  const ids = (v.industryIdentifiers || []).map((x) => x.identifier)
  return {
    title: v.subtitle ? `${v.title}: ${v.subtitle}` : v.title,
    authors: v.authors || [],
    year: Number((v.publishedDate || '').slice(0, 4)) || null,
    publisher: v.publisher || '',
    isbn: pickIsbn(ids),
    cover: (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:'),
    url: (v.canonicalVolumeLink || v.infoLink || '').replace(/^http:/, 'https:'),
    source: 'Google Books',
  }
}

async function getJson(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Book search failed (${res.status})`)
  return res.json()
}

// Up to `limit` matching books, best first.
export async function searchBooks({ title = '', author = '', isbn = '' }, { limit = 6, signal } = {}) {
  title = title.trim()
  author = author.trim()
  const code = cleanIsbn(isbn)
  if (!title && !author && !code) return []

  const ol = new URLSearchParams({ fields: OL_FIELDS, limit: String(limit) })
  if (code) ol.set('q', `isbn:${code}`)
  else {
    if (title) ol.set('title', title)
    if (author) ol.set('author', author)
  }
  let results = []
  try {
    const data = await getJson(`https://openlibrary.org/search.json?${ol}`, signal)
    results = (data.docs || []).filter((d) => d.title).map(fromOpenLibrary)
  } catch (e) {
    if (e.name === 'AbortError') throw e
  }
  if (results.length) return results

  const q = code ? `isbn:${code}` : [title && `intitle:${title}`, author && `inauthor:${author}`].filter(Boolean).join(' ')
  const data = await getJson(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=${limit}&printType=books`, signal)
  return (data.items || []).filter((i) => i.volumeInfo?.title).map(fromGoogle)
}

// "Title by A and B (2017)"
export function bookLabel(book) {
  if (!book) return ''
  const by = book.authors?.length ? ` by ${book.authors.join(' and ')}` : ''
  return `${book.title}${by}${book.year ? ` (${book.year})` : ''}`
}
