import Dialog from './Dialog.jsx'
import { DIFFICULTIES } from '../game/engine.js'

export default function Records({ best, totals, onClose }) {
  if (!totals.games) {
    return (
      <Dialog title="Records" onClose={onClose} small>
        <p>No raids yet. Your best scores will show up here, and they stay in this browser.</p>
      </Dialog>
    )
  }
  return (
    <Dialog title="Records" onClose={onClose} small>
      <dl className="stats three">
        {Object.entries(DIFFICULTIES).map(([key, { label }]) => (
          <div key={key}><dt>{label}</dt><dd>{best[key] ? best[key].toLocaleString() : 'None yet'}</dd></div>
        ))}
      </dl>
      <dl className="stats">
        <div><dt>Latest night</dt><dd>{totals.night}</dd></div>
        <div><dt>Fastest raid</dt><dd>{totals.wpm} wpm</dd></div>
        <div><dt>Longest streak</dt><dd>{totals.streak}</dd></div>
        <div><dt>Monsters beaten</dt><dd>{totals.monsters}</dd></div>
        <div><dt>Words typed</dt><dd>{totals.words.toLocaleString()}</dd></div>
        <div><dt>Raids</dt><dd>{totals.games}</dd></div>
      </dl>
    </Dialog>
  )
}
