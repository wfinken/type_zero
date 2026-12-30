import { useEffect, useRef, useState } from 'react'
import Dialog from './Dialog.jsx'

const SITE = 'https://typezero.williamfinken.com'

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function verdict({ isNew, fell, night, score }) {
  if (!score) return 'Not one word. The mayor has questions.'
  if (isNew) return 'That is your best yet.'
  if (!fell) return 'You left early, with the city still standing.'
  if (night >= 6) return 'They will name a bridge after you.'
  if (night >= 3) return 'A brave stand. The sequel is already filming.'
  return 'They will rebuild. They always do.'
}

export default function Results({ result, onAgain, onMenu }) {
  const [ready, setReady] = useState(false)
  const [shared, setShared] = useState('')
  const again = useRef(null)

  // The player is probably still typing, so ignore keys for a moment.
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 900)
    return () => clearTimeout(id)
  }, [])
  useEffect(() => {
    if (ready) again.current?.focus()
  }, [ready])

  const share = async () => {
    const day = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
    const text = `Type Zero${result.daily ? `, raid of ${day}` : ''}: ${result.score.toLocaleString()} points, night ${result.night}, ${result.wpm} wpm at ${result.accuracy}%. ${SITE}`
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        setShared('Copied')
      }
    } catch (e) {
      if (e.name !== 'AbortError') setShared('Could not copy')
    }
  }

  const slipped = [...new Set(result.breached)].slice(-5)
  return (
    <Dialog title={result.fell ? 'The city fell' : 'Raid over'} onClose={onMenu} closable={false}>
      <p className="verdict">{verdict(result)}</p>
      <p className="final">
        <strong>{result.score.toLocaleString()}</strong>
        <span>{result.daily ? 'Today’s raid' : 'points'}{!result.isNew && result.previous > 0 && `, best ${result.previous.toLocaleString()}`}</span>
      </p>
      <dl className="stats">
        <div><dt>Night</dt><dd>{result.night}</dd></div>
        <div><dt>Speed</dt><dd>{result.wpm} wpm</dd></div>
        <div><dt>Accuracy</dt><dd>{result.accuracy}%</dd></div>
        <div><dt>Longest streak</dt><dd>{result.streak}</dd></div>
        <div><dt>Monsters beaten</dt><dd>{result.monsters}</dd></div>
        <div><dt>Time</dt><dd>{clock(result.time)}</dd></div>
      </dl>
      {(slipped.length > 0 || result.keys.length > 0) && (
        <div className="notes">
          {slipped.length > 0 && <p><b>Got through</b> {slipped.join(', ')}</p>}
          {result.keys.length > 0 && <p><b>Keys to practise</b> {result.keys.map(([k]) => <kbd key={k}>{k}</kbd>)}</p>}
        </div>
      )}
      <div className="actions">
        <button ref={again} className="btn primary" disabled={!ready} onClick={onAgain}>Play again</button>
        <button className="btn" disabled={!ready} onClick={share}>{shared || 'Share result'}</button>
        <button className="btn" disabled={!ready} onClick={onMenu}>Menu</button>
      </div>
    </Dialog>
  )
}
