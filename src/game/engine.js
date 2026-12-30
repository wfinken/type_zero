// Game rules only: no DOM, no timers, no drawing. The same seed always gives
// the same raid, which is what makes "Today's raid" fair.
import { PACKS, SPECIAL_WORDS } from '../data/packs.js'

export const CITY_SIZE = 5
export const POWER_MAX = 10
export const SLOW_TIME = 5
export const MIDAS_TIME = 10
export const START_Y = 0
const LOST_TARGET_GRACE = 0.9
const REST_TIME = 2.6

export const DIFFICULTIES = {
  easy: { label: 'Easy', speed: 0.68, gap: 1.25 },
  normal: { label: 'Normal', speed: 1, gap: 1 },
  hard: { label: 'Hard', speed: 1.3, gap: 0.72 },
}

export const MONSTERS = ['Typosaurus', 'Crabslock', 'Inkblot']

export function makeRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function dailySeed(date = new Date()) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)]
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

export const waveSize = (night) => Math.min(26, 8 + night * 2)
export const bossPhrases = (night) => Math.min(3, 1 + Math.floor((night - 1) / 3))
export const intensity = (night, progress = 0) => Math.min(3, 1 + 0.2 * (night - 1 + progress))

export function createGame({ seed = Date.now(), difficulty = 'normal', pack = 'everyday' } = {}) {
  const g = {
    difficulty,
    pack,
    rng: makeRng(seed),
    t: 0,
    phase: 'rest', // rest -> raid -> boss -> rest ... -> over
    phaseTime: 1.2,
    night: 1,
    spawned: 0,
    nextIn: 0,
    foes: [],
    ids: 0,
    recent: [],
    recentPhrases: [],
    lanes: [],
    input: '',
    targetId: null,
    grace: 0,
    wordStart: 0,
    city: Array(CITY_SIZE).fill(true),
    shield: false,
    slow: 0,
    midas: 0,
    streak: 0,
    power: 0,
    score: 0,
    stats: { words: 0, monsters: 0, bestStreak: 0, hits: 0, misses: 0, chars: 0, typing: 0, breached: [], missedKeys: {} },
    events: [],
  }
  emit(g, 'night', { night: 1 })
  return g
}

function emit(g, type, data = {}) {
  g.events.push({ type, ...data })
}

export function drainEvents(g) {
  const out = g.events
  g.events = []
  return out
}

export const health = (g) => g.city.filter(Boolean).length
export const multiplier = (g) => (Math.floor(g.streak / 5) + 1) * (g.midas > 0 ? 2 : 1)
export const target = (g) => g.foes.find((f) => f.id === g.targetId) || null
export const wpm = (g) => (g.stats.typing > 0 ? g.stats.chars / 5 / (g.stats.typing / 60) : 0)
export const accuracy = (g) => {
  const total = g.stats.hits + g.stats.misses
  return total ? g.stats.hits / total : 1
}

// One word must never be the start of another that could be on screen with it.
const clashes = (word, others) => others.some((o) => o.startsWith(word) || word.startsWith(o))

function freshWord(g, list) {
  let word = pick(g.rng, list)
  for (let i = 0; i < 30 && clashes(word, g.recent); i++) word = pick(g.rng, list)
  g.recent = [...g.recent, word].slice(-24)
  return word
}

function freshLane(g) {
  let lane = g.rng()
  for (let i = 0; i < 12 && g.lanes.some((l) => Math.abs(l - lane) < 0.24); i++) lane = g.rng()
  g.lanes = [...g.lanes, lane].slice(-2)
  return lane
}

function spawnWord(g) {
  const { rng } = g
  const pack = PACKS[g.pack]
  const { speed: speedFactor } = DIFFICULTIES[g.difficulty]
  const level = intensity(g.night, g.spawned / waveSize(g.night))

  // Every random draw happens whether or not it is used, so the word order
  // never depends on how well the player is doing.
  const typeRoll = rng()
  const kindRoll = rng()
  const tierRoll = rng()
  const speedRoll = rng()
  const easyShare = Math.max(0.25, 0.6 - g.night * 0.05)

  let type = 'normal'
  let list = tierRoll < easyShare ? pack.easy : tierRoll < easyShare + 0.35 ? pack.medium : pack.hard
  if (typeRoll > 0.85) {
    type = kindRoll < 0.25 ? 'slow' : kindRoll < 0.5 ? 'gust' : kindRoll < 0.7 ? 'assassin' : kindRoll < 0.85 ? 'midas' : 'shield'
    list = SPECIAL_WORDS[type]
  } else if (typeRoll < 0.2 && health(g) < CITY_SIZE) {
    type = 'health'
  }

  const word = freshWord(g, list)
  const lengthFactor = clamp(5 / word.length, 0.4, 1.5)
  g.foes.push({
    id: ++g.ids,
    word,
    type,
    boss: false,
    lane: freshLane(g),
    y: START_Y,
    speed: ((12 * level + speedRoll * 8) * lengthFactor * speedFactor) / 100,
  })
}

function bossPhrase(g) {
  const list = PACKS[g.pack].boss
  let phrase = pick(g.rng, list)
  for (let i = 0; i < 20 && g.recentPhrases.includes(phrase); i++) phrase = pick(g.rng, list)
  g.recentPhrases = [...g.recentPhrases, phrase].slice(-12)
  return phrase
}

function spawnBoss(g) {
  const hp = bossPhrases(g.night)
  const kind = (g.night - 1) % MONSTERS.length
  const phrases = Array.from({ length: hp }, () => bossPhrase(g))
  g.foes.push({
    id: ++g.ids,
    word: phrases[0],
    phrases, // drawn up front, so an unfinished monster never shifts later nights
    type: 'boss',
    boss: true,
    kind,
    hp,
    maxHp: hp,
    lane: 0.5,
    y: START_Y,
    speed: (0.075 * Math.min(1.6, 1 + (g.night - 1) * 0.05)) * DIFFICULTIES[g.difficulty].speed,
  })
  emit(g, 'boss', { kind, name: MONSTERS[kind] })
}

function clearTarget(g) {
  g.input = ''
  g.targetId = null
}

function removeFoe(g, foe) {
  g.foes = g.foes.filter((f) => f !== foe)
  if (g.targetId === foe.id) {
    clearTarget(g)
    g.grace = LOST_TARGET_GRACE
  }
}

// `slot` is the building nearest the landing spot that is still standing.
function hitCity(g, lane) {
  const at = lane * (CITY_SIZE - 1)
  let slot = -1
  g.city.forEach((up, i) => {
    if (up && (slot < 0 || Math.abs(i - at) < Math.abs(slot - at))) slot = i
  })
  if (slot >= 0) g.city[slot] = false
  return slot
}

function breach(g, foe) {
  removeFoe(g, foe)
  if (foe.type !== 'normal' && !foe.boss) {
    emit(g, 'faded', { foe })
    return
  }
  g.stats.breached.push(foe.word)
  if (g.shield) {
    g.shield = false
    emit(g, 'blocked', { foe })
    return
  }
  g.streak = 0
  const slot = hitCity(g, foe.boss ? 0.75 : foe.lane)
  emit(g, 'breach', { foe, slot })
  if (health(g) === 0) {
    g.phase = 'over'
    clearTarget(g)
    emit(g, 'over')
  }
}

function setPhase(g, phase, time = 0) {
  g.phase = phase
  g.phaseTime = time
}

function endNight(g) {
  g.night += 1
  g.spawned = 0
  setPhase(g, 'rest', REST_TIME)
  emit(g, 'night', { night: g.night })
}

export function step(g, dt) {
  if (g.phase === 'over') return
  dt = Math.min(dt, 0.1)
  g.t += dt
  g.midas = Math.max(0, g.midas - dt)
  g.grace = Math.max(0, g.grace - dt)
  const pace = g.slow > 0 ? 0.5 : 1
  g.slow = Math.max(0, g.slow - dt)

  if (g.phase === 'rest') {
    g.phaseTime -= dt
    if (g.phaseTime <= 0) {
      setPhase(g, 'raid')
      g.nextIn = 0
    }
  } else if (g.phase === 'raid') {
    if (g.spawned < waveSize(g.night)) {
      g.nextIn -= dt * pace
      if (g.nextIn <= 0) {
        spawnWord(g)
        g.spawned += 1
        const level = intensity(g.night, g.spawned / waveSize(g.night))
        g.nextIn = (2.3 / level + g.rng() * 1.3) * DIFFICULTIES[g.difficulty].gap
      }
    } else if (g.foes.length === 0) {
      setPhase(g, 'boss')
      spawnBoss(g)
    }
  }

  for (const foe of [...g.foes]) {
    foe.y += foe.speed * pace * dt
    if (foe.y >= 1 && g.phase !== 'over') breach(g, foe)
  }
  if (g.phase === 'boss' && !g.foes.some((f) => f.boss)) endNight(g)
}

const lowest = (foes) => foes.reduce((a, b) => (b.y > a.y ? b : a))

function scoreFor(foe) {
  return foe.boss ? 100 : foe.word.length
}

function hurtBoss(g, boss) {
  boss.hp -= 1
  if (boss.hp > 0) {
    boss.word = boss.phrases[boss.maxHp - boss.hp]
    boss.y = Math.max(START_Y, boss.y - 0.55)
    emit(g, 'bossHit', { foe: boss })
    return
  }
  removeFoe(g, boss)
  g.grace = 0
  g.stats.monsters += 1
  emit(g, 'bossDown', { foe: boss })
}

function complete(g, foe) {
  const times = multiplier(g)
  const points = scoreFor(foe) * times
  g.score += points
  g.streak += 1
  g.power = Math.min(POWER_MAX, g.power + 1)
  g.stats.words += 1
  g.stats.chars += foe.word.length
  // The clock starts on the first letter, so that letter costs no time.
  g.stats.typing += Math.max(0.05, g.t - g.wordStart) * (foe.word.length / Math.max(1, foe.word.length - 1))
  g.stats.bestStreak = Math.max(g.stats.bestStreak, g.streak)
  clearTarget(g)

  if (foe.boss) {
    emit(g, 'kill', { foe: { ...foe }, points })
    hurtBoss(g, foe)
  } else {
    removeFoe(g, foe)
    emit(g, 'kill', { foe, points })
  }
  if (g.streak % 5 === 0) emit(g, 'streak', { streak: g.streak, foe })

  if (foe.type === 'health') {
    const slot = g.city.indexOf(false)
    if (slot >= 0) {
      g.city[slot] = true
      emit(g, 'repair', { slot })
    }
  } else if (foe.type === 'slow') g.slow = SLOW_TIME
  else if (foe.type === 'midas') g.midas = MIDAS_TIME
  else if (foe.type === 'shield') g.shield = true
  else if (foe.type === 'gust') g.foes.forEach((f) => { f.y = Math.max(START_Y, f.y - 0.22) })
  else if (foe.type === 'assassin' && g.foes.length) {
    const victim = lowest(g.foes)
    const bonus = scoreFor(victim) * times
    g.score += bonus
    removeFoe(g, victim)
    emit(g, 'kill', { foe: victim, points: bonus, sniped: true })
  }
  if (foe.type !== 'normal' && !foe.boss) emit(g, 'power', { kind: foe.type, foe })
}

function miss(g, ch) {
  if (g.grace > 0) return 'ignored'
  g.stats.misses += 1
  const wanted = target(g)?.word[g.input.length]
  if (wanted && wanted !== ' ') g.stats.missedKeys[wanted] = (g.stats.missedKeys[wanted] || 0) + 1
  const lost = g.streak
  g.streak = 0
  emit(g, 'miss', { ch, lost })
  return 'miss'
}

// Wrong letters never stick, so there is nothing to backspace.
export function typeChar(g, raw) {
  const ch = raw.toLowerCase()
  if (g.phase === 'over' || ch.length !== 1) return 'ignored'
  if (ch === ' ' && !g.input) return 'ignored'
  if (!g.foes.length) return 'ignored'

  const next = g.input + ch
  let foe = target(g)
  if (!foe || !foe.word.startsWith(next)) {
    const options = g.foes.filter((f) => f.word.startsWith(next))
    if (!options.length) return miss(g, ch)
    foe = lowest(options)
  }
  if (!g.input) g.wordStart = g.t
  g.input = next
  g.targetId = foe.id
  g.grace = 0
  g.stats.hits += 1
  emit(g, 'hit', { foe, index: next.length - 1, ch })
  if (next === foe.word) complete(g, foe)
  return 'hit'
}

export function release(g) {
  if (!g.input) return
  clearTarget(g)
  emit(g, 'release')
}

export function carriageReturn(g) {
  if (g.phase === 'over' || g.power < POWER_MAX || !g.foes.length) return false
  g.power = 0
  clearTarget(g)
  g.grace = LOST_TARGET_GRACE
  emit(g, 'carriage')
  for (const foe of [...g.foes]) {
    const points = scoreFor(foe)
    g.score += points
    emit(g, 'kill', { foe: { ...foe }, points, swept: true })
    if (foe.boss) hurtBoss(g, foe)
    else removeFoe(g, foe)
  }
  return true
}

export function summary(g) {
  const keys = Object.entries(g.stats.missedKeys).sort((a, b) => b[1] - a[1]).slice(0, 4)
  return {
    score: g.score,
    night: g.night,
    time: g.t,
    words: g.stats.words,
    monsters: g.stats.monsters,
    streak: g.stats.bestStreak,
    wpm: Math.round(wpm(g)),
    accuracy: Math.round(accuracy(g) * 100),
    breached: g.stats.breached,
    keys,
  }
}
