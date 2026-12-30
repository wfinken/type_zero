import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import * as engine from './game/engine.js'
import { Scene } from './game/scene.js'
import { play, setSound, unlockAudio } from './game/audio.js'
import { addResult, load, save } from './game/storage.js'
import Menu from './ui/Menu.jsx'
import Hud from './ui/Hud.jsx'
import Console from './ui/Console.jsx'
import Results from './ui/Results.jsx'
import Dialog from './ui/Dialog.jsx'
import HowTo from './ui/HowTo.jsx'
import Records from './ui/Records.jsx'

const RESUME_PAUSE = 0.7 // seconds to get your hands back on the keys

const snapshot = (g) => ({
  score: g.score,
  times: engine.multiplier(g),
  gold: g.midas > 0,
  night: g.night,
  streak: g.streak,
  wpm: Math.round(engine.wpm(g)),
  city: engine.health(g),
  shield: g.shield,
  slow: Math.ceil(g.slow),
  midas: Math.ceil(g.midas),
  power: g.power,
})

export default function App() {
  const [screen, setScreen] = useState('menu') // menu | play | pause | over
  const [dialog, setDialog] = useState(null) // howto | records
  const [data, setData] = useState(load)
  const [hud, setHud] = useState(null)
  const [banner, setBanner] = useState(null)
  const [news, setNews] = useState('')
  const [result, setResult] = useState(null)

  const canvasRef = useRef(null)
  const inputRef = useRef(null)
  const gameRef = useRef(null)
  const sceneRef = useRef(null)
  const holdRef = useRef(0)
  const live = useRef({ screen, data })

  useEffect(() => {
    live.current = { screen, data }
  }, [screen, data])

  useEffect(() => {
    save(data)
    setSound(data.settings.sound)
  }, [data])

  const setSetting = (key, value) => setData((d) => ({ ...d, settings: { ...d.settings, [key]: value } }))

  const finish = useCallback(() => {
    const g = gameRef.current
    if (!g || g.recorded) return
    g.recorded = true
    const summary = engine.summary(g)
    const { record, data: next } = addResult(live.current.data, g.slot, summary)
    setData(next)
    setResult({ ...summary, ...record, daily: g.daily, difficulty: g.difficulty, fell: engine.health(g) === 0 })
    setScreen('over')
  }, [])

  const start = useCallback((daily = false) => {
    unlockAudio()
    const { settings } = live.current.data
    const seed = daily ? engine.dailySeed() : Math.floor(Math.random() * 2 ** 31)
    const g = engine.createGame(daily ? { seed } : { seed, difficulty: settings.difficulty, pack: settings.pack })
    g.daily = daily
    g.slot = daily ? `daily:${seed}` : settings.difficulty
    gameRef.current = g
    sceneRef.current?.reset()
    holdRef.current = 0
    // Phones only open the keyboard if focus happens inside the tap itself.
    flushSync(() => {
      setHud(snapshot(g))
      setBanner(null)
      setDialog(null)
      setScreen('play')
    })
    inputRef.current.value = ''
    inputRef.current.focus()
  }, [])

  const resume = () => {
    unlockAudio()
    holdRef.current = RESUME_PAUSE
    flushSync(() => setScreen('play'))
    inputRef.current.focus()
  }

  const toMenu = () => {
    gameRef.current = null
    sceneRef.current?.reset()
    setScreen('menu')
  }

  const pause = useCallback(() => setScreen((s) => (s === 'play' ? 'pause' : s)), [])

  // --- The frame loop --------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current
    const scene = new Scene(canvas)
    sceneRef.current = scene
    if (import.meta.env.DEV) window.typeZero = { gameRef, scene }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let hudKey = ''
    let bannerTimer = 0

    const announce = (e, g) => {
      if (e.type === 'night') {
        show(`Night ${e.night}`, e.night === 1 ? 'Type the words before they land' : 'Another wave is coming in')
        setNews(`Night ${e.night}`)
      } else if (e.type === 'boss') {
        show(e.name, 'Type its line to drive it off', true)
        setNews(`${e.name} approaches`)
      } else if (e.type === 'breach') {
        const left = engine.health(g)
        setNews(`${e.foe.word} landed. ${left} building${left === 1 ? '' : 's'} left.`)
      }
    }
    const show = (title, line, alarm = false) => {
      setBanner({ title, line, alarm })
      clearTimeout(bannerTimer)
      bannerTimer = setTimeout(() => setBanner(null), 2100)
    }

    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      const g = gameRef.current
      const { screen } = live.current
      scene.calm = calm.matches
      scene.resize(canvas.clientWidth, canvas.clientHeight)
      if (!scene.w || !scene.h) return

      if (g && screen === 'play') {
        if (holdRef.current > 0) holdRef.current -= dt
        else engine.step(g, dt)
      }
      if (g) {
        for (const e of engine.drainEvents(g)) {
          scene.handle(e, g)
          play(e.type)
          announce(e, g)
          if (e.type === 'over') setTimeout(finish, 1300)
        }
        if (inputRef.current && inputRef.current.value !== g.input) inputRef.current.value = g.input
        const next = snapshot(g)
        const key = Object.values(next).join()
        if (key !== hudKey) {
          hudKey = key
          setHud(next)
        }
      }

      const menu = !g
      const wide = scene.w >= 860
      const panel = menu && !wide ? document.getElementById('menu-panel') : null
      scene.lift = panel ? Math.min(panel.offsetHeight - 6, scene.h * 0.7) : 0
      scene.focusX = menu && wide ? 0.72 : 0.5
      const top = document.getElementById('hud')
      scene.top = top ? top.offsetHeight + 26 : 90
      scene.draw(g, dt, { menu, frozen: screen === 'pause' })
    }
    frame = requestAnimationFrame(tick)

    // Words are measured on the canvas, so measure again once the fonts land.
    Promise.all(["700 20px 'Sometype Mono'", "20px 'Dela Gothic One'"].map((f) => document.fonts.load(f)))
      .then(() => scene.fontsReady())
      .catch(() => {})

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(bannerTimer)
    }
  }, [finish])

  // --- Keyboard and window ---------------------------------------------------
  useEffect(() => {
    let typed = ''
    const onKey = (e) => {
      const { screen } = live.current
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        if (screen === 'play') pause()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      if (screen === 'menu' && !document.querySelector('dialog[open]')) {
        typed = (typed + e.key.toLowerCase()).slice(-5)
        if (typed === 'start') {
          e.preventDefault()
          typed = ''
          start()
        }
      }
    }
    const onHide = () => document.hidden && pause()
    window.addEventListener('keydown', onKey)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [pause, start])

  // Keep the whole game above a phone's on-screen keyboard.
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const fit = () => {
      const root = document.documentElement.style
      root.setProperty('--view-h', `${view.height}px`)
      root.setProperty('--view-top', `${view.offsetTop}px`)
    }
    fit()
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit)
      view.removeEventListener('scroll', fit)
    }
  }, [])

  // --- Typing ------------------------------------------------------------------
  // Reads the field rather than key events, which phones do not send reliably.
  const onType = (value) => {
    const g = gameRef.current
    if (!g || live.current.screen !== 'play') return
    unlockAudio()
    if (value.length < g.input.length) engine.release(g)
    else {
      const added = value.toLowerCase().startsWith(g.input) ? value.slice(g.input.length) : value.slice(-1)
      for (const ch of added) engine.typeChar(g, ch)
    }
    inputRef.current.value = g.input
  }

  const onReturn = () => {
    const g = gameRef.current
    if (g && live.current.screen === 'play') engine.carriageReturn(g)
    inputRef.current?.focus()
  }

  const { settings, best, totals } = data
  const inGame = screen !== 'menu'
  const toggleSound = () => {
    setSetting('sound', !settings.sound)
    setSound(!settings.sound)
    unlockAudio()
  }

  return (
    <div className={`app ${inGame ? 'in-game' : 'in-menu'}`}>
      <div className="stage">
        <canvas ref={canvasRef} aria-hidden="true" />
        {inGame && hud && <Hud {...hud} onPause={pause} />}
        {banner && screen === 'play' && (
          <div className={`banner ${banner.alarm ? 'alarm' : ''}`} key={banner.title} aria-hidden="true">
            <strong>{banner.title}</strong>
            <span>{banner.line}</span>
          </div>
        )}
        {screen === 'menu' && (
          <Menu
            settings={settings}
            best={best}
            dailyBest={best[`daily:${engine.dailySeed()}`]}
            onSetting={setSetting}
            onStart={() => start(false)}
            onDaily={() => start(true)}
            onHowTo={() => setDialog('howto')}
            onRecords={() => setDialog('records')}
            onSound={toggleSound}
          />
        )}
      </div>

      {inGame && <Console inputRef={inputRef} power={hud?.power ?? 0} streak={hud?.streak ?? 0} active={screen === 'play'} onType={onType} onReturn={onReturn} />}

      {screen === 'pause' && (
        <Dialog title="Intermission" onClose={resume} small>
          <p>The words are holding still. Your streak is safe.</p>
          <div className="stack">
            <button className="btn primary" onClick={resume} autoFocus>Resume</button>
            <button className="btn" onClick={toggleSound} aria-pressed={settings.sound}>Sound {settings.sound ? 'on' : 'off'}</button>
            <button className="btn" onClick={finish}>End this raid</button>
          </div>
        </Dialog>
      )}
      {screen === 'over' && result && (
        <Results result={result} onAgain={() => start(result.daily)} onMenu={toMenu} />
      )}
      {dialog === 'howto' && <HowTo onClose={() => setDialog(null)} />}
      {dialog === 'records' && <Records best={best} totals={totals} onClose={() => setDialog(null)} />}
      <p className="sr-only" role="status">{news}</p>
    </div>
  )
}
