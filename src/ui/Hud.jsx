import { CITY_SIZE } from '../game/engine.js'

export default function Hud({ score, times, gold, night, wpm, city, shield, slow, midas, onPause }) {
  return (
    <div className="hud" id="hud">
      <div className="hud-score">
        <strong>{score.toLocaleString()}</strong>
        <span className={`times ${gold ? 'gold' : times > 1 ? 'up' : ''}`}>×{times}</span>
      </div>
      <div className="hud-mid">
        <span>Night {night}</span>
        <span className={`pips ${city <= 2 ? 'low' : ''}`} role="img" aria-label={`${city} of ${CITY_SIZE} buildings standing`}>
          {Array.from({ length: CITY_SIZE }, (_, i) => <i key={i} className={i < city ? 'up' : ''} />)}
        </span>
        {shield && <b className="tag shield">Shield</b>}
        {slow > 0 && <b className="tag slow">Freeze {slow}</b>}
        {midas > 0 && <b className="tag midas">Gold {midas}</b>}
      </div>
      <div className="hud-right">
        <span className="wpm"><strong>{wpm}</strong> wpm</span>
        <button className="icon-btn" onClick={onPause} aria-label="Pause">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
        </button>
      </div>
    </div>
  )
}
