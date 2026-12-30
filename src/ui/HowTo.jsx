import Dialog from './Dialog.jsx'
import { ICONS, SPECIALS } from '../game/icons.js'

export default function HowTo({ onClose }) {
  return (
    <Dialog title="How to play" onClose={onClose}>
      <p>
        Type a word to destroy it before it lands. Each one that lands takes out a building, and when all five are gone, so is the city.
      </p>
      <dl className="keys">
        <dt>Letters</dt>
        <dd>Your first letter picks the lowest word that starts with it. A wrong letter won’t stick, but it ends your streak.</dd>
        <dt>Backspace</dt>
        <dd>Lets go of the word, so you can pick another. Your streak is safe.</dd>
        <dt>Enter</dt>
        <dd>Carriage return. Clears the whole sky, once ten words have charged it.</dd>
        <dt>Esc</dt>
        <dd>Pauses the game.</dd>
      </dl>
      <h3>Streaks</h3>
      <p>Every five words without a slip raises your score multiplier by one.</p>
      <h3>Monsters</h3>
      <p>One wades in at the end of each night. Type the line above its head to drive it off. From night 4 they take more than one line, and a carriage return only counts as one.</p>
      <h3>Bonus words</h3>
      <p>Coloured words help you when you type them. They do no harm if they land.</p>
      <ul className="bonuses">
        {Object.entries(SPECIALS).map(([key, { label, color, text }]) => (
          <li key={key}>
            <span className="chip" style={{ background: color }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[key]} /></svg>
            </span>
            <div><strong>{label}</strong>{text}</div>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
