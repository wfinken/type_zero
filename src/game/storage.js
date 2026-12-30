// Storage can be missing or blocked (private windows, itch.io's frame), and
// the game has to work anyway.
const KEY = 'typezero.v2'

const DEFAULTS = {
  settings: { sound: true, difficulty: 'normal', pack: 'everyday' },
  best: {}, // by difficulty, then 'daily:20261230'
  totals: { games: 0, words: 0, monsters: 0, night: 0, wpm: 0, streak: 0 },
}

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {}
    return {
      settings: { ...DEFAULTS.settings, ...saved.settings },
      best: { ...saved.best },
      totals: { ...DEFAULTS.totals, ...saved.totals },
    }
  } catch {
    return structuredClone(DEFAULTS)
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // Playing without records is fine.
  }
}

export function addResult(data, slot, result) {
  const previous = data.best[slot] || 0
  // Only today's raid is worth keeping.
  const best = Object.fromEntries(Object.entries(data.best).filter(([k]) => !k.startsWith('daily:') || k === slot))
  best[slot] = Math.max(previous, result.score)
  const t = data.totals
  return {
    record: { previous, isNew: result.score > previous },
    data: {
      ...data,
      best,
      totals: {
        games: t.games + 1,
        words: t.words + result.words,
        monsters: t.monsters + result.monsters,
        night: Math.max(t.night, result.night),
        // A couple of lucky words is not a typing speed.
        wpm: result.words >= 10 ? Math.max(t.wpm, result.wpm) : t.wpm,
        streak: Math.max(t.streak, result.streak),
      },
    },
  }
}
