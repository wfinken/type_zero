import { POWER_MAX } from '../game/engine.js'

export default function Console({ inputRef, power, streak, active, onType, onReturn }) {
  const ready = power >= POWER_MAX
  return (
    <div className="console">
      <label className="field">
        <span className="sr-only">Type the falling words</span>
        <input
          ref={inputRef}
          id="typing"
          type="text"
          placeholder="Type a falling word"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          enterKeyHint="go"
          disabled={!active}
          onInput={(e) => onType(e.target.value)}
          onPaste={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onReturn()
            } else if (e.key === 'Tab') e.preventDefault()
          }}
          onBlur={(e) => {
            // Clicking the scenery should not cost you the keyboard.
            const el = e.target
            if (!e.relatedTarget) setTimeout(() => !el.disabled && document.hasFocus() && el.focus(), 0)
          }}
        />
        <span className={`streak ${streak >= 5 ? 'hot' : ''}`}>{streak > 0 && `${streak} in a row`}</span>
      </label>
      <button
        className={`return ${ready ? 'ready' : ''}`}
        disabled={!ready || !active}
        onPointerDown={(e) => e.preventDefault()}
        onClick={onReturn}
        aria-label={ready ? 'Carriage return: clear the sky' : `Carriage return, ${power} of ${POWER_MAX} words charged`}
      >
        <span className="return-text">{ready ? 'Return!' : 'Return'}</span>
        <span className="cells" aria-hidden="true">
          {Array.from({ length: POWER_MAX }, (_, i) => <i key={i} className={i < power ? 'on' : ''} />)}
        </span>
      </button>
    </div>
  )
}
