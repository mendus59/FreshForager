import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { parseRecipeText } from '../lib/recipeText.js'
import { useData } from '../state/DataContext.jsx'

// Phone photos are large; OCR is faster and no less accurate on ~2400 px greyscale.
async function prepareImage(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.filter = 'grayscale(1) contrast(1.15)'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return canvas
}

export default function ScanRecipe() {
  const { user } = useData()
  const navigate = useNavigate()
  const [photos, setPhotos] = useState([]) // [{ file, url }]
  const [status, setStatus] = useState(null) // { label, progress }
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const workerRef = useRef(null)

  const photosRef = useRef(photos)
  useEffect(() => {
    photosRef.current = photos
  }, [photos])
  useEffect(() => () => {
    workerRef.current?.terminate()
    photosRef.current.forEach((p) => URL.revokeObjectURL(p.url))
  }, [])

  const addPhotos = (files) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'))
    if (!list.length) return
    setPhotos((p) => [...p, ...list.map((file) => ({ file, url: URL.createObjectURL(file) }))])
    setText('')
  }
  const removePhoto = (i) => {
    URL.revokeObjectURL(photos[i].url)
    setPhotos((p) => p.filter((_, j) => j !== i))
  }

  const read = async () => {
    setError(null)
    setText('')
    try {
      let current = 0
      setStatus({ label: 'Loading the text reader…', progress: 0 })
      if (!workerRef.current) {
        const { createWorker } = await import('tesseract.js')
        workerRef.current = await createWorker('eng', 1, {
          logger: (m) => {
            if (m.status === 'recognizing text') setStatus({ label: `Reading photo ${current + 1} of ${photos.length}…`, progress: m.progress })
          },
        })
      }
      const pages = []
      for (current = 0; current < photos.length; current++) {
        setStatus({ label: `Reading photo ${current + 1} of ${photos.length}…`, progress: 0 })
        const canvas = await prepareImage(photos[current].file)
        const { data } = await workerRef.current.recognize(canvas)
        pages.push(data.text.trim())
      }
      const all = pages.join('\n\n')
      setText(all)
      if (!all.trim()) setError("Couldn't find any text. Try a sharper, well-lit photo taken straight on.")
    } catch (e) {
      setError(`Couldn't read the photo: ${e.message || e}`)
    } finally {
      setStatus(null)
    }
  }

  const review = () => {
    const draft = parseRecipeText(text)
    navigate('/my-recipes/new', { state: { draft: { ...draft, scanned: true, ocrText: text } } })
  }

  return (
    <div className="scan-page">
      <Link to="/my-recipes" className="small">← My recipes</Link>
      <h1>Scan a cookbook recipe</h1>
      <p className="muted">
        Take a photo of a recipe page (or several, if it runs over), and FreshForager reads the text, sorts it into
        ingredients and steps, and lets you check everything before it's saved{user ? ' to your account' : ' on this device'}.
        Photos are read in your browser and aren't uploaded.
      </p>
      {!user && <p className="notice small">You're not signed in, so scanned recipes are stored on this device only.</p>}

      <section className="card">
        <h2>1. Add photos</h2>
        <div className="actions">
          <label className="button">
            Take or choose photos
            <input type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
          </label>
          <span className="tiny muted">Lay the book flat, fill the frame with the recipe, and avoid shadows.</span>
        </div>
        {photos.length > 0 && (
          <div className="scan-thumbs">
            {photos.map((p, i) => (
              <figure key={p.url}>
                <img src={p.url} alt={`Recipe photo ${i + 1}`} />
                <button type="button" className="icon-button" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`}>×</button>
              </figure>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>2. Read the text</h2>
        <button type="button" className="button" disabled={!photos.length || !!status} onClick={read}>
          {text ? 'Read again' : 'Read recipe'}
        </button>
        {status && (
          <div className="scan-progress" role="status">
            <span className="small">{status.label}</span>
            <progress max="1" value={status.progress} />
          </div>
        )}
        {error && <p className="notice error small">{error}</p>}
        {text && (
          <>
            <p className="small muted">Fix any misread words here if you like; you can also edit everything on the next step.</p>
            <textarea rows={14} value={text} onChange={(e) => setText(e.target.value)} aria-label="Text read from the photos" />
          </>
        )}
      </section>

      <div className="actions">
        <button type="button" className="button" disabled={!text.trim() || !!status} onClick={review}>3. Review recipe and add the book →</button>
      </div>
    </div>
  )
}
