import { DIFFICULTIES } from '../game/engine.js'
import { PACKS } from '../data/packs.js'

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      {Object.entries(options).map(([key, { label }]) => (
        <label key={key}>
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  )
}

export default function Menu({ settings, best, dailyBest, onSetting, onStart, onDaily, onHowTo, onRecords, onSound }) {
  const top = best[settings.difficulty]
  return (
    <main className="menu">
      <h1><span>Type</span> <span>Zero</span></h1>
      <div className="panel" id="menu-panel">
        <p className="lede">Words are falling on the city. You are the giant typewriter.</p>
        <Choice legend="Speed" name="difficulty" options={DIFFICULTIES} value={settings.difficulty} onChange={(v) => onSetting('difficulty', v)} />
        <Choice legend="Words" name="pack" options={PACKS} value={settings.pack} onChange={(v) => onSetting('pack', v)} />
        <button className="btn primary big" onClick={onStart}>
          Start
          {top > 0 && <small>Your best: {top.toLocaleString()}</small>}
        </button>
        <button className="btn big" onClick={onDaily}>
          Today’s raid
          <small>{dailyBest ? `Your best today: ${dailyBest.toLocaleString()}` : 'The same words for everyone'}</small>
        </button>
        <div className="row">
          <button className="btn quiet" onClick={onHowTo}>How to play</button>
          <button className="btn quiet" onClick={onRecords}>Records</button>
          <button className="btn quiet" onClick={onSound} aria-pressed={settings.sound}>Sound {settings.sound ? 'on' : 'off'}</button>
        </div>
      </div>
    </main>
  )
}
