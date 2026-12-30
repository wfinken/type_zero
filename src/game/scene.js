// Draws one frame of the city, the robot and everything falling on it.
import { drawRobot, muzzle, MONSTER_ART, box, poly, INK, CREAM, RED, YELLOW } from './actors.js'
import { ICONS, SPECIALS } from './icons.js'
import { target, POWER_MAX, SLOW_TIME } from './engine.js'

const TAU = Math.PI * 2
const MONO = "'Sometype Mono', ui-monospace, Menlo, Consolas, monospace"
const POSTER = "'Dela Gothic One', Impact, sans-serif"
const SLOTS = [0.1, 0.3, 0.5, 0.7, 0.9]

// One sky per night, in rotation.
const SKIES = [
  { top: '#0b6b78', low: '#ffd98a', disc: '#e8452f', far: '#4b9a94', near: '#2d7780', sea: '#17606e', foam: '#8fd0c0', town: '#1f4f5c' },
  { top: '#14254f', low: '#5d86c4', disc: '#f2b84b', far: '#3b5f9c', near: '#2a4a82', sea: '#1c3768', foam: '#8db4e6', town: '#162c55' },
  { top: '#274a3c', low: '#c3d38a', disc: '#e8863a', far: '#6b9168', near: '#4a7352', sea: '#2b5747', foam: '#b7d9a4', town: '#1f4437' },
  { top: '#8c2330', low: '#ffb27a', disc: '#ffcf5c', far: '#c9604f', near: '#a4413f', sea: '#702b3a', foam: '#ffbf9c', town: '#5a2132' },
]

const paths = Object.fromEntries(Object.entries(ICONS).map(([k, d]) => [k, new Path2D(d)]))
const lerp = (a, b, k) => a + (b - a) * k

export class Scene {
  constructor(canvas) {
    this.canvas = canvas
    this.c = canvas.getContext('2d')
    this.widths = new Map()
    this.keys = new Map()
    this.recoil = [0, 0]
    this.aim = -Math.PI / 2 + 0.3
    this.bits = []
    this.slugs = []
    this.notes = []
    this.placed = new Map()
    this.collapse = Array(5).fill(1) // 1 standing, 0 rubble
    this.time = 0
    this.shake = 0
    this.flash = 0
    this.hurt = 0
    this.sweep = 0
    this.nudge = 0
    this.calm = false
    this.lift = 0
    this.focusX = 0.5
    this.top = 70
  }

  resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (this.w === w && this.h === h && this.dpr === dpr) return
    Object.assign(this, { w, h, dpr })
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.backdropKey = ''
  }

  /** Clear everything left over from the last game. */
  reset() {
    this.bits = []
    this.slugs = []
    this.notes = []
    this.placed.clear()
    this.collapse.fill(1)
    this.shake = this.flash = this.hurt = this.sweep = this.nudge = 0
  }

  fontsReady() {
    this.widths.clear()
  }

  // --- Layout ---------------------------------------------------------------

  measure() {
    const h = this.h - this.lift
    this.ground = h - Math.max(8, h * 0.03)
    this.u = Math.min(h / 100, this.w / 78, 8.5)
    this.horizon = this.ground - 24 * this.u
    this.roof = this.ground - 9 * this.u
    this.robotX = this.w * this.focusX
    this.robotY = this.ground - 3 * this.u
    this.robotScale = this.u * (this.menu ? 1.15 : 0.92)
    this.size = this.w < 600 ? 17 : 20
  }

  textWidth(text, size) {
    const key = `${size}|${text}`
    if (!this.widths.has(key)) {
      this.c.font = `700 ${size}px ${MONO}`
      this.widths.set(key, this.c.measureText(text).width)
    }
    return this.widths.get(key)
  }

  wrap(phrase, size, max) {
    const lines = []
    let line = ''
    for (const word of phrase.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && this.textWidth(next, size) > max) {
        lines.push(line)
        line = word
      } else line = next
    }
    return [...lines, line]
  }

  place(foe) {
    const { w, size } = this
    if (foe.boss) {
      const art = MONSTER_ART[foe.kind]
      const scale = this.u * lerp(0.4, 1.08, foe.y)
      const x = w * lerp(0.8, w < 600 ? 0.7 : 0.76, foe.y)
      const y = lerp(this.horizon + 5 * this.u, this.ground, foe.y)
      const big = size + 3
      const lines = this.wrap(foe.word, big, Math.min(w - 56, 620))
      const tw = Math.max(...lines.map((l) => this.textWidth(l, big))) + 32
      const th = lines.length * (big + 8) + 26
      const tx = Math.max(12, Math.min(w - tw - 12, x - tw / 2))
      const ty = Math.max(this.top, y - art.tall * scale - th - 12)
      return { x: tx + tw / 2, y: ty + th / 2, tx, ty, tw, th, lines, big, scale, footX: x, footY: y }
    }
    const icon = foe.type !== 'normal'
    const tw = this.textWidth(foe.word, size) + (icon ? 50 : 24)
    const th = size + 18
    const tx = 10 + foe.lane * (w - 20 - tw)
    const y = lerp(this.top, this.roof - th / 2, foe.y)
    return { x: tx + tw / 2, y, tx, ty: y - th / 2, tw, th, icon }
  }

  // --- Reactions to the game --------------------------------------------------

  handle(e, g) {
    const at = e.foe && (this.placed.get(e.foe.id) || (this.u ? this.place(e.foe) : null))
    if (e.type === 'hit' && at) {
      const m = muzzle(this.aim)
      this.slugs.push({ x: this.robotX + m.x * this.robotScale, y: this.robotY + m.y * this.robotScale, id: e.foe.id, to: at, ch: e.ch, k: 0 })
      this.keys.set((e.ch.charCodeAt(0) * 7) % 25, 1)
      this.recoil[m.side < 0 ? 0 : 1] = 1
    } else if (e.type === 'kill' && at) {
      this.explode(e.foe, at)
      this.note(`+${e.points}`, at.x, at.y, e.foe.boss ? 34 : 22, CREAM)
    } else if (e.type === 'power') {
      this.note(SPECIALS[e.kind].label, at.x, at.y - 28, 26, SPECIALS[e.kind].color)
    } else if (e.type === 'streak') {
      this.note(`${e.streak} in a row`, this.w / 2, this.top + 34, 26, YELLOW)
    } else if (e.type === 'miss') {
      this.nudge = 1
    } else if (e.type === 'breach') {
      this.shake = 1
      this.hurt = 1.4
      this.flash = 0.5
      const x = SLOTS[Math.max(0, e.slot)] * this.w
      this.smoke(x, this.ground - 6 * this.u, 26)
    } else if (e.type === 'blocked') {
      this.note('Blocked', at.x, this.roof - 30, 26, SPECIALS.shield.color)
      this.burst(at.x, this.roof, SPECIALS.shield.color, 22, 240)
    } else if (e.type === 'boss') {
      this.shake = 0.6
    } else if (e.type === 'bossHit') {
      this.shake = 0.5
    } else if (e.type === 'bossDown') {
      this.shake = 0.9
      if (at) this.burst(at.footX, at.footY - 25 * at.scale, YELLOW, 60, 420)
    } else if (e.type === 'carriage') {
      this.sweep = 1
      this.shake = 0.7
    } else if (e.type === 'repair') {
      this.burst(SLOTS[e.slot] * this.w, this.ground - 12 * this.u, SPECIALS.health.color, 18, 160)
    }
    if (g && e.type === 'over') this.hurt = 99
  }

  explode(foe, at) {
    const letters = foe.word.replace(/[ -]/g, '')
    ;[...letters].forEach((ch, i) => {
      const a = Math.random() * TAU
      const v = 90 + Math.random() * 210
      this.bits.push({ ch, x: at.x + (i - letters.length / 2) * 11, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, spin: (Math.random() - 0.5) * 9, r: 0, size: 20, life: 0.9, max: 0.9, color: CREAM })
    })
    const color = foe.type === 'normal' || foe.boss ? YELLOW : SPECIALS[foe.type].color
    this.burst(at.x, at.y, color, 12, 260)
    this.bits.push({ ring: true, x: at.x, y: at.y, vx: 0, vy: 0, size: foe.boss ? 120 : 54, life: 0.35, max: 0.35, color })
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < (this.calm ? count / 3 : count); i++) {
      const a = Math.random() * TAU
      const v = speed * (0.3 + Math.random() * 0.7)
      const life = 0.4 + Math.random() * 0.4
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, size: 3 + Math.random() * 5, life, max: life, color })
    }
  }

  smoke(x, y, count) {
    for (let i = 0; i < count; i++) {
      const life = 0.8 + Math.random() * 0.9
      this.bits.push({ smoke: true, x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 90, size: 10 + Math.random() * 16, life, max: life, color: i % 3 ? '#4b5a60' : '#ff8a3c' })
    }
  }

  note(text, x, y, size, color) {
    this.c.font = `${size}px ${POSTER}`
    const half = this.c.measureText(text).width / 2 + 8
    this.notes.push({ text, x: Math.max(half, Math.min(this.w - half, x)), y, size, color, life: 1.1 })
  }

  // --- Drawing ------------------------------------------------------------------

  draw(g, dt, { menu = false, frozen = false } = {}) {
    this.menu = menu
    this.measure()
    const { c, w, h } = this
    if (!frozen) this.advance(dt, g)

    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.save()
    if (this.shake > 0 && !this.calm) {
      const s = this.shake * this.shake * 9
      c.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s)
    }
    this.backdrop(g ? g.night : 1)

    const foes = g ? g.foes : []
    this.placed.clear()
    foes.forEach((f) => this.placed.set(f.id, this.place(f)))
    const boss = foes.find((f) => f.boss)
    if (boss) this.monster(boss.kind, this.placed.get(boss.id), boss)
    else if (menu) this.monster(0, { footX: w * (w < 800 ? 0.17 : 0.93), footY: this.horizon + 9 * this.u, scale: this.u * 0.62 })

    this.town()
    this.robot(g)
    this.city(g)
    if (g?.shield) this.dome()

    this.shots()
    const aimed = g && target(g)
    for (const f of foes) if (f !== aimed && !f.boss) this.word(f, g, false)
    if (boss) this.phrase(boss, g, aimed === boss)
    if (aimed && !aimed.boss) this.word(aimed, g, true)

    this.effects()
    c.restore()

    if (g?.slow > 0) {
      c.fillStyle = `rgba(169,228,255,${0.22 * Math.min(1, g.slow / (SLOW_TIME * 0.2))})`
      c.fillRect(0, 0, w, h)
    }
    if (this.flash > 0 && !this.calm) {
      c.fillStyle = `rgba(230,59,46,${this.flash * 0.5})`
      c.fillRect(0, 0, w, h)
    }
  }

  advance(dt, g) {
    this.time += dt
    const cool = (v, rate) => Math.max(0, v - dt * rate)
    this.shake = cool(this.shake, 2)
    this.flash = cool(this.flash, 1.6)
    this.sweep = cool(this.sweep, 1.9)
    this.nudge = cool(this.nudge, 6)
    if (this.hurt < 90) this.hurt = cool(this.hurt, 1)
    this.recoil = this.recoil.map((r) => cool(r, 9))
    for (const [k, v] of this.keys) v - dt * 6 > 0 ? this.keys.set(k, v - dt * 6) : this.keys.delete(k)
    for (let i = 0; i < 5; i++) {
      const goal = !g || g.city[i] ? 1 : 0
      this.collapse[i] += (goal - this.collapse[i]) * Math.min(1, dt * 7)
    }

    const aimed = g && target(g)
    const p = aimed && this.placed.get(aimed.id)
    let want = -Math.PI / 2 + 0.55 + Math.sin(this.time * 0.6) * 0.25
    if (p) want = Math.atan2(p.y - (this.robotY - 29 * this.robotScale), p.x - this.robotX)
    // Never point the cannon through the robot's own feet.
    if (want > 0) want = want > Math.PI / 2 ? -Math.PI : 0
    this.aim += (want - this.aim) * Math.min(1, dt * 16)

    for (const s of this.slugs) {
      s.k += dt / 0.11
      s.to = this.placed.get(s.id) || s.to
    }
    this.slugs = this.slugs.filter((s) => s.k < 1)
    for (const b of this.bits) {
      b.life -= dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (!b.smoke && !b.ring) b.vy += 520 * dt
      if (b.ch) b.r += b.spin * dt
    }
    this.bits = this.bits.filter((b) => b.life > 0).slice(-400)
    for (const n of this.notes) {
      n.life -= dt
      n.y -= 36 * dt
    }
    this.notes = this.notes.filter((n) => n.life > 0)
  }

  // Everything that never moves is painted once and reused.
  backdrop(night) {
    const { w, h, dpr } = this
    const key = [w, h, dpr, night % 4, this.lift, this.menu].join()
    if (key !== this.backdropKey) {
      this.backdropKey = key
      this.back = document.createElement('canvas')
      this.back.width = Math.round((w + 24) * dpr)
      this.back.height = Math.round((h + 24) * dpr)
      const c = this.back.getContext('2d')
      c.setTransform(dpr, 0, 0, dpr, 12 * dpr, 12 * dpr)
      this.sky = SKIES[(night - 1) % SKIES.length]
      this.paintBackdrop(c)
    }
    this.c.drawImage(this.back, -12, -12, w + 24, h + 24)

    // Moving glints on the sea
    const { c, u, horizon, sky } = this
    c.fillStyle = sky.foam
    for (let i = 0; i < 14; i++) {
      const y = horizon + ((i * 37) % 13) * u + u
      const x = ((i * 0.173 + this.time * 0.006 * (1 + (i % 3))) % 1.1) * w - 0.05 * w
      const len = (5 + (i % 4) * 4) * u
      box(c, x, y, len, Math.max(1.5, 0.35 * u), 2)
      c.fill()
    }
  }

  paintBackdrop(c) {
    const { w, h, u, horizon, sky, robotX } = this
    const g = c.createLinearGradient(0, 0, 0, horizon)
    g.addColorStop(0, sky.top)
    g.addColorStop(1, sky.low)
    c.fillStyle = g
    c.fillRect(-12, -12, w + 24, h + 24)

    // Poster rays
    const cx = robotX
    const cy = horizon - 24 * u
    c.save()
    c.globalAlpha = 0.09
    c.fillStyle = CREAM
    const far = Math.hypot(w, h) * 1.2
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU
      poly(c, [[cx, cy], [cx + Math.cos(a) * far, cy + Math.sin(a) * far], [cx + Math.cos(a + 0.17) * far, cy + Math.sin(a + 0.17) * far]])
      c.fill()
    }
    c.restore()

    c.beginPath()
    c.arc(cx, cy, 31 * u, 0, TAU)
    c.fillStyle = sky.disc
    c.fill()

    // Printed-ink dots along the lower half of the disc
    c.save()
    c.clip()
    c.fillStyle = sky.low
    const gap = Math.max(7, 1.7 * u)
    for (let y = 0; y < 32 * u; y += gap)
      for (let x = -32 * u; x < 32 * u; x += gap) {
        c.beginPath()
        c.arc(cx + x + ((y / gap) % 2 ? gap / 2 : 0), cy + y, gap * 0.52 * (y / (32 * u)), 0, TAU)
        c.fill()
      }
    c.restore()

    // Clouds with flat bottoms
    c.fillStyle = CREAM
    for (const [fx, fy, s, a] of [[0.12, 0.3, 1.1, 0.55], [0.86, 0.2, 1.3, 0.5], [0.66, 0.52, 0.8, 0.6], [0.3, 0.6, 0.7, 0.6]]) {
      const x = fx * w
      const y = fy * horizon
      const k = s * u * 1.25
      c.globalAlpha = a
      box(c, x - 14 * k, y - 3 * k, 28 * k, 3.2 * k, 1.6 * k)
      c.fill()
      box(c, x - 8 * k, y - 5.6 * k, 14 * k, 5 * k, 2.5 * k)
      c.fill()
      box(c, x - 20 * k, y + 1.2 * k, 17 * k, 1.5 * k, 0.8 * k)
      c.fill()
    }
    c.globalAlpha = 1

    // Islands
    const hills = (color, base, peaks) => {
      c.fillStyle = color
      for (const [x, wide, tall] of peaks) {
        c.beginPath()
        c.moveTo(x * w - wide * u, base)
        c.quadraticCurveTo(x * w - wide * 0.25 * u, base - tall * u, x * w - 2 * u, base - tall * u)
        c.lineTo(x * w + 2 * u, base - tall * u)
        c.quadraticCurveTo(x * w + wide * 0.25 * u, base - tall * u, x * w + wide * u, base)
        c.fill()
      }
    }
    hills(sky.far, horizon + 1, [[0.08, 34, 17], [0.96, 30, 12]])
    hills(sky.near, horizon + 1, [[0.24, 24, 8], [0.82, 32, 7], [-0.02, 22, 10]])

    c.fillStyle = sky.sea
    c.fillRect(-12, horizon, w + 24, h - horizon + 24)
  }

  // Low background houses, so the big five stand out.
  town() {
    const { c, w, h, u, ground, sky } = this
    c.fillStyle = sky.town
    const step = 6.2 * u
    for (let i = -1; i < w / step + 1; i++) {
      const tall = (6 + ((i * 7919) % 5 + 5) % 5 * 1.3) * u
      c.fillRect(i * step, ground - tall, step * 0.92, tall)
      if (i % 3 === 0) {
        poly(c, [[i * step, ground - tall], [i * step + step * 0.46, ground - tall - 2.4 * u], [i * step + step * 0.92, ground - tall]])
        c.fill()
      }
    }
    c.fillRect(-12, ground - 5 * u, w + 24, 6 * u)
    c.fillStyle = INK
    c.fillRect(-12, ground, w + 24, h - ground + 24)
  }

  robot(g) {
    const { c } = this
    c.save()
    c.translate(this.robotX, this.robotY)
    c.scale(this.robotScale, this.robotScale)
    const mood = g?.phase === 'over' ? 'over' : this.hurt > 0.2 && this.hurt < 90 ? 'hurt' : g && g.power >= POWER_MAX ? 'ready' : 'calm'
    drawRobot(c, { t: this.time, aim: this.aim, recoil: this.recoil, keys: this.keys, mood, sway: this.calm ? 0 : 1, carriage: Math.sin(this.sweep * Math.PI * 2) })
    c.restore()
  }

  monster(kind, at, foe) {
    const { c } = this
    const sway = this.calm ? 0.2 : 1
    c.save()
    c.translate(at.footX + (foe ? Math.sin(this.time * 1.1) * at.scale : 0), at.footY)
    c.scale(at.scale, at.scale)
    MONSTER_ART[kind].draw(c, this.time, sway)
    // Wading: the sea covers its feet until it reaches the shore.
    const depth = foe ? Math.max(0, 1 - foe.y * 1.4) * 10 : 10
    if (depth > 0.5) {
      c.fillStyle = this.sky.sea
      c.fillRect(-52, -depth, 104, depth + 3)
      c.fillStyle = this.sky.foam
      box(c, -30, -depth - 0.7, 60, 1.6, 0.8)
      c.fill()
    }
    c.restore()
  }

  city(g) {
    const { c, w, u, ground } = this
    const lit = '#ffd76a'
    const windows = (x, y, cols, rows, dx, dy, ww, hh, seed) => {
      for (let r = 0; r < rows; r++)
        for (let i = 0; i < cols; i++) {
          c.fillStyle = (r * 5 + i * 3 + seed) % 4 ? lit : '#6d5638'
          c.fillRect(x + i * dx, y + r * dy, ww, hh)
        }
    }
    const block = (x, y, bw, bh, fill, shade) => {
      c.fillStyle = fill
      c.fillRect(x, y, bw, bh)
      c.fillStyle = shade
      c.fillRect(x + bw * 0.68, y, bw * 0.32, bh)
    }
    const art = [
      () => { // Clock tower
        block(-4.5, -21, 9, 21, '#c9824a', '#96562f')
        poly(c, [[-5.5, -21], [0, -28], [5.5, -21]])
        c.fillStyle = '#7a2f28'
        c.fill()
        c.beginPath()
        c.arc(0, -16.5, 3, 0, TAU)
        c.fillStyle = CREAM
        c.fill()
        c.strokeStyle = INK
        c.lineWidth = 0.6
        c.beginPath()
        c.moveTo(0, -18.6)
        c.lineTo(0, -16.5)
        c.lineTo(1.5, -15.8)
        c.stroke()
        windows(-2.8, -11, 2, 3, 3.6, 3.4, 2, 2.2, 1)
      },
      () => { // Picture house
        block(-7.500, -13, 15, 13, '#d8b26a', '#a9803f')
        block(-2, -21, 4, 21, '#c4362b', '#8e2019')
        c.fillStyle = CREAM
        c.font = `2.600px ${POSTER}`
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        ;['C', 'I', 'N', 'E'].forEach((l, i) => c.fillText(l, 0, -18.7 + i * 3))
        box(c, -8.5, -7.500, 17, 2.6, 0.5)
        c.fillStyle = CREAM
        c.fill()
        windows(-6.5, -4, 5, 1, 2.9, 1, 1.8, 4, 1)
      },
      () => { // Town hall
        block(-9, -9.5, 18, 9.5, '#e0d3b0', '#b09f76')
        poly(c, [[-10, -9.5], [0, -15], [10, -9.5]])
        c.fillStyle = '#8fa79a'
        c.fill()
        c.fillStyle = INK
        c.fillRect(-0.25, -20, 0.5, 6)
        poly(c, [[0.2, -20], [5, -18.600], [0.2, -17.2]])
        c.fillStyle = RED
        c.fill()
        windows(-7.4, -7.2, 6, 1, 2.7, 1, 1.4, 7.2, 2)
      },
      () => { // Radio tower
        c.strokeStyle = '#a92319'
        c.lineWidth = 0.9
        c.beginPath()
        for (const s of [-1, 1]) {
          c.moveTo(s * 5, 0)
          c.lineTo(s * 0.7, -27)
        }
        for (let i = 0; i < 5; i++) {
          const a = 5 - i * 0.88
          const b = 5 - (i + 1) * 0.88
          c.moveTo(-a, -i * 5.5)
          c.lineTo(b, -(i + 1) * 5.5)
          c.moveTo(a, -i * 5.5)
          c.lineTo(-b, -(i + 1) * 5.5)
        }
        c.stroke()
        block(-6.5, -5, 13, 5, '#7b98a0', '#4f6b74')
        windows(-5.2, -3.7, 4, 1, 2.8, 1, 1.8, 2, 3)
        c.beginPath()
        c.arc(0, -28, 1.3, 0, TAU)
        c.fillStyle = Math.sin(this.time * 4) > 0 ? '#ff6a4d' : '#7a2f28'
        c.fill()
      },
      () => { // Hotel
        block(-6.500, -22, 13, 22, '#5f7fa8', '#3c5878')
        windows(-5, -19.5, 4, 5, 2.8, 3.8, 1.7, 2.3, 2)
        box(c, -5.5, -26, 11, 4, 0.6)
        c.fillStyle = INK
        c.fill()
        c.fillStyle = YELLOW
        c.font = `2.700px ${POSTER}`
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('HOTEL', 0, -23.8)
      },
    ]
    SLOTS.forEach((slot, i) => {
      const up = this.collapse[i]
      c.save()
      c.translate(slot * w, ground)
      c.scale(u, u)
      if (up > 0.02) {
        c.save()
        c.beginPath()
        c.rect(-14, -34, 28, 34)
        c.clip()
        c.translate(0, (1 - up) * 30)
        c.rotate((1 - up) * (i % 2 ? 0.2 : -0.2))
        art[i]()
        c.restore()
      }
      if (up < 0.6) {
        poly(c, [[-8, 0], [-6.5, -3.4], [-4, -2.2], [-2.6, -5.6], [-0.4, -3], [2, -4.4], [3.6, -1.9], [6, -3.200], [8, 0]])
        c.fillStyle = '#2c3a40'
        c.fill()
        c.fillStyle = '#ff8a3c'
        c.fillRect(-3.4, -1.7, 1.6, 0.9)
        c.fillRect(2.4, -1.5, 1.2, 0.8)
        if (g && !this.calm && g.phase !== 'over' && Math.random() < 0.02) this.smoke(slot * w, ground - 3 * u, 1)
      }
      c.restore()
    })
  }

  dome() {
    const { c, w, u, ground } = this
    c.save()
    c.beginPath()
    c.ellipse(w / 2, ground, w * 0.56, 33 * u, 0, Math.PI, TAU)
    c.fillStyle = 'rgba(185,227,107,.14)'
    c.fill()
    c.strokeStyle = SPECIALS.shield.color
    c.lineWidth = 3
    c.setLineDash([16, 9])
    c.lineDashOffset = this.calm ? 0 : -this.time * 26
    c.stroke()
    c.restore()
  }

  letters(text, typed, x, y, size) {
    const { c } = this
    c.font = `700 ${size}px ${MONO}`
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    const done = text.slice(0, typed)
    if (done) {
      c.fillStyle = '#b3a37c'
      c.fillText(done, x, y)
    }
    c.fillStyle = INK
    c.fillText(text.slice(typed), x + (done ? this.textWidth(done, size) : 0), y)
  }

  card(p, color, aimed) {
    const { c } = this
    c.fillStyle = 'rgba(16,34,43,.45)'
    box(c, p.tx + 3, p.ty + 4, p.tw, p.th, 6)
    c.fill()
    box(c, p.tx, p.ty, p.tw, p.th, 6)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = aimed ? RED : INK
    c.lineWidth = aimed ? 4 : 2
    c.stroke()
  }

  word(foe, g, aimed) {
    const { c, size } = this
    const p = { ...this.placed.get(foe.id) }
    if (aimed && this.nudge > 0 && !this.calm) p.tx += Math.sin(this.nudge * 14) * 5
    const color = foe.type === 'normal' ? CREAM : SPECIALS[foe.type].color

    // Speed streaks
    const tail = Math.min(110, foe.speed * this.h * 0.42) * Math.min(1, foe.y * 9)
    if (tail > 4) {
      const grad = c.createLinearGradient(0, p.ty - tail, 0, p.ty)
      grad.addColorStop(0, 'rgba(255,244,214,0)')
      grad.addColorStop(1, 'rgba(255,244,214,.6)')
      c.fillStyle = grad
      const n = 3
      for (let i = 0; i < n; i++) {
        const len = tail * (i === 1 ? 1 : 0.62)
        c.fillRect(p.tx + (p.tw * (i + 1)) / (n + 1) - p.tw * 0.07, p.ty - len, p.tw * 0.14, len)
      }
    }
    this.card(p, color, aimed)
    let x = p.tx + 12
    if (p.icon) {
      c.save()
      c.translate(p.tx + 9, p.y - 10)
      c.scale(20 / 24, 20 / 24)
      c.strokeStyle = INK
      c.lineWidth = 2.6
      c.lineCap = c.lineJoin = 'round'
      c.stroke(paths[foe.type])
      c.restore()
      x = p.tx + 38
    }
    this.letters(foe.word, aimed ? g.input.length : 0, x, p.y + 1, size)
  }

  phrase(foe, g, aimed) {
    const { c } = this
    const p = { ...this.placed.get(foe.id) }
    if (aimed && this.nudge > 0 && !this.calm) p.tx += Math.sin(this.nudge * 14) * 5
    poly(c, [[p.footX - 9, p.ty + p.th - 2], [p.footX + 9, p.ty + p.th - 2], [p.footX, p.ty + p.th + 11]])
    c.fillStyle = aimed ? RED : INK
    c.fill()
    this.card(p, CREAM, aimed)
    let start = 0
    p.lines.forEach((line, i) => {
      const typed = aimed ? Math.max(0, Math.min(line.length, g.input.length - start)) : 0
      const y = p.ty + 10 + (i + 0.5) * (p.big + 8)
      this.letters(line, typed, p.tx + 16, y, p.big)
      // Show the space that is due between two lines or words
      if (aimed && foe.word[g.input.length] === ' ' && g.input.length >= start && g.input.length <= start + line.length) {
        c.fillStyle = RED
        c.fillRect(p.tx + 16 + this.textWidth(line.slice(0, g.input.length - start), p.big), y + p.big * 0.45, p.big * 0.55, 3)
      }
      start += line.length + 1
    })
    // One bar per phrase left, and the current bar runs out as it approaches
    const gap = 5
    const bw = (p.tw - 32 - gap * (foe.maxHp - 1)) / foe.maxHp
    for (let i = 0; i < foe.maxHp; i++) {
      const x = p.tx + 16 + i * (bw + gap)
      const y = p.ty + p.th - 12
      c.fillStyle = '#d9c79a'
      c.fillRect(x, y, bw, 5)
      const fill = i < foe.hp - 1 ? 1 : i === foe.hp - 1 ? 1 - Math.max(0, foe.y) : 0
      c.fillStyle = RED
      c.fillRect(x, y, bw * fill, 5)
    }
  }

  // Drawn under the cards, so a shot never hides the letter you need next.
  shots() {
    const { c } = this
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const s of this.slugs) {
      const x = lerp(s.x, s.to.x, s.k)
      const y = lerp(s.y, s.to.y, s.k)
      c.strokeStyle = YELLOW
      c.lineWidth = 4
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(lerp(s.x, s.to.x, Math.max(0, s.k - 0.3)), lerp(s.y, s.to.y, Math.max(0, s.k - 0.3)))
      c.lineTo(x, y)
      c.stroke()
      c.font = `700 22px ${MONO}`
      c.lineWidth = 5
      c.strokeStyle = INK
      c.strokeText(s.ch, x, y)
      c.fillStyle = CREAM
      c.fillText(s.ch, x, y)
    }
  }

  effects() {
    const { c, w, h } = this
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const b of this.bits) {
      const k = b.life / b.max
      c.globalAlpha = Math.min(1, k * 1.8)
      if (b.ring) {
        c.beginPath()
        c.arc(b.x, b.y, b.size * (1 - k * k), 0, TAU)
        c.strokeStyle = b.color
        c.lineWidth = 7 * k
        c.stroke()
      } else if (b.ch) {
        c.save()
        c.translate(b.x, b.y)
        c.rotate(b.r)
        c.font = `700 ${b.size}px ${MONO}`
        c.lineWidth = 5
        c.strokeStyle = INK
        c.strokeText(b.ch, 0, 0)
        c.fillStyle = b.color
        c.fillText(b.ch, 0, 0)
        c.restore()
      } else {
        c.globalAlpha = b.smoke ? k * 0.55 : k
        c.fillStyle = b.color
        c.beginPath()
        c.arc(b.x, b.y, b.smoke ? b.size * (1.7 - k * 0.7) : b.size * k, 0, TAU)
        c.fill()
      }
    }
    c.globalAlpha = 1
    if (this.sweep > 0) {
      const x = lerp(-0.15, 1.15, 1 - this.sweep) * w
      c.fillStyle = 'rgba(255,244,214,.35)'
      c.fillRect(0, 0, Math.max(0, x), h)
      c.fillStyle = CREAM
      c.fillRect(x - 16, 0, 32, h)
      c.fillStyle = RED
      c.fillRect(x + 16, 0, 9, h)
    }
    for (const n of this.notes) {
      c.globalAlpha = Math.min(1, n.life * 2.5)
      c.font = `${n.size}px ${POSTER}`
      c.lineJoin = 'round'
      c.lineWidth = 7
      c.strokeStyle = INK
      c.strokeText(n.text, n.x, n.y)
      c.fillStyle = n.color
      c.fillText(n.text, n.x, n.y)
    }
    c.globalAlpha = 1
  }
}
