import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../src/game/engine.js'
import { PACKS } from '../src/data/packs.js'

const foe = (g, word, extra = {}) => {
  const f = { id: ++g.ids, word, type: 'normal', boss: false, lane: 0.5, y: 0.2, speed: 0.1, ...extra }
  g.foes.push(f)
  return f
}
const game = (opts) => {
  const g = E.createGame({ seed: 7, ...opts })
  g.phase = 'raid'
  g.nextIn = 999
  return g
}
const type = (g, s) => [...s].forEach((c) => E.typeChar(g, c))

test('typing a word destroys it and scores its length', () => {
  const g = game()
  foe(g, 'robot')
  type(g, 'Robot')
  assert.equal(g.foes.length, 0)
  assert.equal(g.score, 5)
  assert.equal(g.streak, 1)
  assert.equal(g.input, '')
})

test('the lowest matching word is targeted, and typing can switch target', () => {
  const g = game()
  const high = foe(g, 'tea', { y: 0.1 })
  const low = foe(g, 'tomato', { y: 0.6 })
  type(g, 't')
  assert.equal(g.targetId, low.id)
  type(g, 'e')
  assert.equal(g.targetId, high.id)
})

test('a wrong letter does not stick but ends the streak', () => {
  const g = game()
  foe(g, 'lamp')
  g.streak = 7
  type(g, 'lx')
  assert.equal(g.input, 'l')
  assert.equal(g.streak, 0)
  assert.deepEqual(g.stats.missedKeys, { a: 1 })
  type(g, 'amp')
  assert.equal(g.score, 4)
})

test('letting go of a word keeps the streak', () => {
  const g = game()
  foe(g, 'lamp')
  g.streak = 7
  type(g, 'la')
  E.release(g)
  assert.equal(g.input, '')
  assert.equal(g.streak, 7)
})

test('finishing off a word that just landed is not a miss', () => {
  const g = game()
  foe(g, 'lamp', { y: 0.999 })
  type(g, 'lam')
  E.step(g, 0.1)
  assert.equal(g.foes.length, 0)
  foe(g, 'zebra')
  type(g, 'p')
  assert.equal(g.stats.misses, 0)
})

test('a landed word costs one building; five end the game', () => {
  const g = game()
  for (let i = 5; i > 0; i--) {
    assert.equal(E.health(g), i)
    foe(g, 'lamp', { y: 0.999 })
    E.step(g, 0.1)
  }
  assert.equal(g.phase, 'over')
  assert.equal(E.typeChar(g, 'l'), 'ignored')
})

test('missed bonus words are harmless', () => {
  const g = game()
  g.streak = 4
  foe(g, 'gold', { type: 'midas', y: 0.999 })
  E.step(g, 0.1)
  assert.equal(E.health(g), 5)
  assert.equal(g.streak, 4)
})

test('shield, repair, slow, gust, midas and assassin', () => {
  const g = game()
  foe(g, 'dome', { type: 'shield' })
  type(g, 'dome')
  foe(g, 'lamp', { y: 0.999 })
  E.step(g, 0.1)
  assert.equal(E.health(g), 5)
  assert.equal(g.shield, false)

  g.city[2] = false
  foe(g, 'heart', { type: 'health' })
  type(g, 'heart')
  assert.equal(E.health(g), 5)

  foe(g, 'frost', { type: 'slow' })
  type(g, 'frost')
  assert.equal(g.slow, E.SLOW_TIME)

  const pushed = foe(g, 'zebra', { y: 0.5 })
  foe(g, 'wind', { type: 'gust' })
  type(g, 'wind')
  assert.ok(Math.abs(pushed.y - 0.28) < 1e-9)

  foe(g, 'hunt', { type: 'assassin' })
  type(g, 'hunt')
  assert.equal(g.foes.length, 0)

  g.streak = 0
  foe(g, 'gold', { type: 'midas' })
  type(g, 'gold')
  assert.equal(E.multiplier(g), 2)
  // A second coin restarts the clock in full.
  for (let i = 0; i < 50; i++) E.step(g, 0.1)
  foe(g, 'coin', { type: 'midas' })
  type(g, 'coin')
  assert.equal(g.midas, E.MIDAS_TIME)
})

test('a multi-phrase monster needs every phrase', () => {
  const g = game()
  const boss = foe(g, 'no plan b', { boss: true, type: 'boss', hp: 2, maxHp: 2, phrases: ['no plan b', 'close the beaches'], y: 0.8 })
  g.phase = 'boss'
  type(g, 'no plan b')
  assert.equal(boss.hp, 1)
  assert.ok(boss.y < 0.3)
  assert.equal(g.input, '')
  type(g, boss.word)
  assert.equal(g.stats.monsters, 1)
  E.step(g, 0.01)
  assert.equal(g.night, 2)
})

test('carriage return needs a full charge and clears the sky', () => {
  const g = game()
  foe(g, 'lamp')
  foe(g, 'zebra')
  assert.equal(E.carriageReturn(g), false)
  g.power = E.POWER_MAX
  assert.equal(E.carriageReturn(g), true)
  assert.equal(g.foes.length, 0)
  assert.equal(g.score, 9)
  assert.equal(g.power, 0)
})

// Plays perfectly or not at all, and records the words offered.
function run(seed, skill, seconds = 90) {
  const g = E.createGame({ seed })
  const seen = []
  let last = 0
  for (let i = 0; i < seconds * 20 && g.phase !== 'over'; i++) {
    E.step(g, 0.05)
    const words = g.foes.map((f) => f.word)
    for (const a of words) for (const b of words) assert.ok(a === b || !a.startsWith(b), `${a} / ${b}`)
    g.foes.filter((f) => f.id > last && !f.boss).forEach((f) => { last = f.id; seen.push(f.word) })
    if (g.foes.length && i % skill === 0) type(g, E.target(g)?.word ?? g.foes[0].word)
  }
  return { g, seen }
}

test('the same seed gives everyone the same words, however they play', () => {
  const a = run(20261230, 3).seen
  const b = run(20261230, 40).seen
  const n = Math.min(a.length, b.length, E.waveSize(1))
  assert.ok(n >= 10)
  assert.deepEqual(a.slice(0, n), b.slice(0, n))
  assert.notDeepEqual(a.slice(0, n), run(20261231, 3).seen.slice(0, n))
})

test('a perfect typist gets through several nights', () => {
  const { g } = run(3, 3, 300)
  assert.equal(E.health(g), 5)
  assert.ok(g.night >= 4)
  assert.equal(E.accuracy(g), 1)
})

test('every pack can be typed on a plain keyboard', () => {
  for (const p of Object.values(PACKS))
    for (const tier of ['easy', 'medium', 'hard', 'boss'])
      for (const w of p[tier]) assert.match(w, /^[a-z0-9]+([ -][a-z0-9]+)*$/)
})
