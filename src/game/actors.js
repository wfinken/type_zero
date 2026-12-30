// The cast, drawn in "units". Each function expects the canvas origin at the
// character's feet, with y going up as negative numbers.
export const INK = '#10222b'
export const CREAM = '#fff4d6'
export const RED = '#e63b2e'
export const YELLOW = '#ffc93c'

const TAU = Math.PI * 2

export function poly(c, points) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
}

export function box(c, x, y, w, h, r = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

// Fill the current path, then lay a flat shadow over part of it.
function shaded(c, fill, shadow, shape) {
  c.fillStyle = fill
  c.fill()
  c.save()
  c.clip()
  c.fillStyle = shadow
  shape()
  c.fill()
  c.restore()
}

const circle = (c, x, y, r) => {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
}

// --- Type Zero, the typewriter robot (about 50 units tall) -------------------

const STEEL = '#5b8896'
const STEEL_DARK = '#365a68'
const STEEL_DEEP = '#203c48'

function arm(c, side, angle, recoil) {
  c.save()
  c.translate(side * 16, -29)
  c.rotate(angle)
  box(c, 0, -2.6, 13, 5.2, 2)
  shaded(c, STEEL, STEEL_DARK, () => box(c, 0, 0.4, 13, 4))
  c.translate(-recoil * 3, 0)
  box(c, 11, -4, 9, 8, 1.5)
  shaded(c, RED, '#a92319', () => box(c, 11, 1, 9, 4))
  box(c, 19.5, -2.6, 3, 5.2, 0.8)
  c.fillStyle = INK
  c.fill()
  c.restore()
  circle(c, side * 15.5, -29, 4.6)
  shaded(c, STEEL, STEEL_DARK, () => circle(c, side * 15.5 + 1.5, -27, 4.6))
}

/**
 * @param s.aim angle from the robot's chest to its target, in radians
 * @param s.keys Map of key index -> how freshly it was pressed, 0..1
 * @param s.mood 'calm' | 'hurt' | 'ready' | 'over'
 */
export function drawRobot(c, s) {
  const { t, aim, recoil = [0, 0], keys, mood, carriage = 0, sway = 1 } = s
  const breathe = Math.sin(t * 2) * 0.35 * sway

  for (const side of [-1, 1]) {
    box(c, side * 7 - 3.4, -13, 6.8, 11, 1)
    shaded(c, STEEL_DARK, STEEL_DEEP, () => box(c, side * 7 + 0.4, -13, 5, 12))
    box(c, side * 7.6 - 5.5, -4.5, 11, 4.5, 1.6)
    c.fillStyle = STEEL_DEEP
    c.fill()
  }

  c.save()
  c.translate(0, -breathe)

  // Paper head, which rolls up out of the platen
  c.save()
  c.translate(carriage * 5, 0)
  c.save()
  c.rotate(Math.sin(t * 1.3) * 0.02 * sway)
  box(c, -9.5, -55, 19, 20, 0.8)
  shaded(c, CREAM, '#ecd9a8', () => box(c, 4.5, -56, 6, 22))
  c.strokeStyle = '#d9c489'
  c.lineWidth = 0.35
  for (const y of [-52.4, -40.4]) {
    c.beginPath()
    c.moveTo(-7.5, y)
    c.lineTo(mood === 'over' ? -2 : 7.5, y)
    c.stroke()
  }
  const look = { x: Math.cos(aim) * 0.9, y: Math.sin(aim) * 0.9 }
  c.fillStyle = INK
  c.strokeStyle = INK
  c.lineWidth = 1.1
  c.lineCap = 'round'
  for (const x of [-4.3, 4.3]) {
    if (mood === 'hurt' || mood === 'over') {
      c.beginPath()
      c.moveTo(x - 1.6, -48.6)
      c.lineTo(x + 1.6, -45.4)
      c.moveTo(x + 1.6, -48.6)
      c.lineTo(x - 1.6, -45.4)
      c.stroke()
    } else {
      circle(c, x + look.x, -47 + look.y, mood === 'ready' ? 2.4 : 1.8)
      c.fillStyle = mood === 'ready' ? RED : INK
      c.fill()
    }
  }
  if (mood !== 'hurt' && mood !== 'over') {
    c.beginPath()
    c.moveTo(-7, -51)
    c.lineTo(-2.4, -49.8)
    c.moveTo(7, -51)
    c.lineTo(2.4, -49.8)
    c.stroke()
  }
  c.beginPath()
  if (mood === 'over') c.arc(0, -40.6, 2.2, Math.PI * 1.15, Math.PI * 1.85)
  else {
    c.moveTo(-2.4, -42.8)
    c.lineTo(2.4, -42.8)
  }
  c.stroke()
  c.restore()

  // Platen
  box(c, -17, -38.5, 34, 5.5, 2.4)
  shaded(c, '#2a3d46', INK, () => box(c, -17, -35.5, 34, 4))
  for (const side of [-1, 1]) {
    box(c, side * 18.6 - 1.8, -39.2, 3.6, 7, 1)
    c.fillStyle = RED
    c.fill()
  }
  c.restore()

  // Body
  poly(c, [[-14, -34], [14, -34], [17.5, -12], [15, -9.5], [-15, -9.5], [-17.5, -12]])
  shaded(c, STEEL, STEEL_DARK, () => poly(c, [[5, -35], [20, -35], [20, -8], [9, -8]]))
  c.fillStyle = '#8fb6c0'
  poly(c, [[-14, -34], [14, -34], [14.3, -32.8], [-14.3, -32.8]])
  c.fill()
  // Name plate
  box(c, -7.5, -31.6, 15, 4.4, 0.7)
  c.fillStyle = RED
  c.fill()
  c.fillStyle = CREAM
  c.font = "3.200px 'Dela Gothic One', sans-serif"
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('ZERO', 0, -29.2)
  // Keys
  let index = 0
  for (const [row, count] of [[0, 8], [1, 9], [2, 8]]) {
    for (let i = 0; i < count; i++, index++) {
      const lit = keys?.get(index) || 0
      const x = (i - (count - 1) / 2) * 3.1
      const y = -23.6 + row * 4.1
      circle(c, x, y + 0.6, 1.3)
      c.fillStyle = STEEL_DEEP
      c.fill()
      circle(c, x, y + lit * 0.5, 1.25)
      c.fillStyle = lit > 0.05 ? YELLOW : CREAM
      c.fill()
    }
  }
  box(c, -6.5, -12.2, 13, 1.7, 0.8)
  c.fillStyle = CREAM
  c.fill()

  const left = Math.cos(aim) < 0
  const idleL = Math.PI - 0.9 + Math.sin(t * 1.7) * 0.05 * sway
  const idleR = 0.9 - Math.sin(t * 1.7) * 0.05 * sway
  const down = mood === 'over'
  arm(c, -1, down ? Math.PI / 2 + 0.2 : left ? aim : idleL, recoil[0])
  arm(c, 1, down ? Math.PI / 2 - 0.2 : left ? idleR : aim, recoil[1])
  c.restore()
}

/** Where a slug leaves the robot's hand, in the same units as drawRobot. */
export function muzzle(aim) {
  const side = Math.cos(aim) < 0 ? -1 : 1
  return { x: side * 16 + Math.cos(aim) * 22, y: -29 + Math.sin(aim) * 22, side }
}

// --- Monsters (about 60 units tall) -------------------------------------------

function eye(c, x, y, r, t, look = -0.4) {
  circle(c, x, y, r)
  c.fillStyle = '#fffbe9'
  c.fill()
  const blink = Math.sin(t * 0.9) > 0.985
  if (blink) return
  circle(c, x + look * r, y + r * 0.1, r * 0.45)
  c.fillStyle = INK
  c.fill()
}

function typosaurus(c, t, sway) {
  const step = Math.sin(t * 2.2) * sway
  const G = '#4f8f3f'
  const D = '#33652f'
  // Tail
  c.beginPath()
  c.moveTo(8, -26)
  c.bezierCurveTo(26, -20, 34, -8, 46, -14 + step * 2)
  c.bezierCurveTo(38, 0, 20, 2, 4, 0)
  c.closePath()
  shaded(c, G, D, () => poly(c, [[0, -7], [50, -7], [50, 4], [0, 4]]))
  // Dorsal plates are keycaps that fell off something
  ;[[2, -57, 0.5], [9, -48, 0.75], [14, -37, 1], [18, -25, 0.85], [26, -15, 0.6]].forEach(([x, y, k], i) => {
    c.save()
    c.translate(x, y)
    c.rotate(0.55 + i * 0.12)
    c.scale(k, k)
    box(c, -5, -6, 11, 11, 2)
    shaded(c, YELLOW, '#d9962a', () => box(c, 1.5, -7, 6, 14))
    c.restore()
  })
  for (const [x, lift] of [[9, Math.max(0, step)], [-7, Math.max(0, -step)]]) {
    box(c, x - 6, -15 - lift * 2, 12, 15, 4)
    c.fillStyle = x > 0 ? D : G
    c.fill()
    c.fillStyle = CREAM
    for (const i of [-4, -1, 2]) {
      poly(c, [[x + i - 1.6, -lift * 2], [x + i + 1.2, -lift * 2], [x + i - 0.6, -3 - lift * 2]])
      c.fill()
    }
  }
  // Body
  c.beginPath()
  c.moveTo(-14, -6)
  c.bezierCurveTo(-19, -24, -11, -34, -9, -42)
  c.lineTo(8, -50)
  c.bezierCurveTo(12, -38, 20, -26, 17, -8)
  c.bezierCurveTo(10, -2, -8, -2, -14, -6)
  c.closePath()
  shaded(c, G, D, () => {
    c.beginPath()
    c.ellipse(16, -20, 11, 34, 0.1, 0, TAU)
  })
  c.beginPath()
  c.ellipse(-6, -21, 7.5, 14, 0.12, 0, TAU)
  c.fillStyle = '#d6dd8c'
  c.fill()
  c.strokeStyle = '#a7b560'
  c.lineWidth = 0.7
  for (const y of [-29, -24, -19, -14]) {
    c.beginPath()
    c.moveTo(-12, y)
    c.quadraticCurveTo(-6, y + 2.4, 0.5, y)
    c.stroke()
  }
  // Arm
  c.save()
  c.translate(-8, -33)
  c.rotate(0.35 + step * 0.12)
  box(c, -11, -2, 13, 5, 2.5)
  c.fillStyle = D
  c.fill()
  c.restore()
  // Head
  c.save()
  c.translate(0, step * 0.6)
  const jaw = 0.18 + Math.max(0, Math.sin(t * 1.4)) * 0.22 * sway
  c.save()
  c.translate(-3, -46)
  c.rotate(-jaw)
  poly(c, [[2, -2], [-19, 0], [-17, 4.500], [3, 6]])
  c.fillStyle = D
  c.fill()
  c.fillStyle = CREAM
  for (let i = 0; i < 5; i++) {
    poly(c, [[-17 + i * 3, 0.3], [-14.6 + i * 3, 0.1], [-15.8 + i * 3, -2.4]])
    c.fill()
  }
  c.restore()
  c.beginPath()
  c.moveTo(9, -45)
  c.bezierCurveTo(12, -58, 2, -63, -6, -60)
  c.lineTo(-22, -54)
  c.quadraticCurveTo(-26, -51, -23, -47.5)
  c.lineTo(-4, -46)
  c.closePath()
  shaded(c, G, D, () => {
    c.beginPath()
    c.ellipse(9, -48, 9, 12, 0.3, 0, TAU)
  })
  c.fillStyle = CREAM
  for (let i = 0; i < 6; i++) {
    poly(c, [[-22 + i * 3, -47.7], [-19.6 + i * 3, -47.4], [-20.8 + i * 3, -44.6]])
    c.fill()
  }
  eye(c, -7, -55, 2.7, t)
  c.strokeStyle = INK
  c.lineWidth = 1.2
  c.beginPath()
  c.moveTo(-11, -57.6)
  c.lineTo(-4, -59.4)
  c.stroke()
  circle(c, -21.5, -51.8, 0.7)
  c.fillStyle = INK
  c.fill()
  c.restore()
}

function crabslock(c, t, sway) {
  const R = '#d9512c'
  const D = '#9c2f1d'
  const s = Math.sin(t * 3) * sway
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = D
      c.lineWidth = 4 - i * 0.6
      c.beginPath()
      c.moveTo(side * (12 + i * 3), -18 + i * 2)
      c.lineTo(side * (25 + i * 3), -24 + i * 5 + s * (i % 2 ? 1 : -1))
      c.lineTo(side * (27 + i * 3.500), 0)
      c.stroke()
    }
    // Claw
    c.save()
    c.translate(side * 25, -36 + s * side)
    c.strokeStyle = R
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(-side * 9, 12)
    c.lineTo(0, 4)
    c.stroke()
    c.scale(side, 1)
    const open = 0.28 + Math.max(0, Math.sin(t * 2 + side)) * 0.25 * sway
    for (const [turn, flip] of [[-open, 1], [open, -1]]) {
      c.save()
      c.rotate(turn - 0.9)
      c.scale(1, flip)
      c.beginPath()
      c.moveTo(-3, 0)
      c.bezierCurveTo(0, -11, 13, -11, 19, -1)
      c.bezierCurveTo(12, -4, 7, 0, -3, 0)
      c.closePath()
      shaded(c, R, D, () => box(c, -4, -3.5, 24, 5))
      c.restore()
    }
    c.restore()
    // Eye stalk
    c.strokeStyle = R
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(side * 6, -34)
    c.lineTo(side * 8, -46 + s * 0.5)
    c.stroke()
    eye(c, side * 8, -48 + s * 0.5, 4.2, t)
  }
  // Shell
  c.beginPath()
  c.moveTo(-25, -18)
  c.bezierCurveTo(-24, -40, 24, -40, 25, -18)
  c.bezierCurveTo(20, -4, -20, -4, -25, -18)
  c.closePath()
  shaded(c, R, D, () => {
    c.beginPath()
    c.ellipse(5, -5, 32, 14, -0.12, 0, TAU)
  })
  // The key it is named after, with its light on
  box(c, -14, -33.5, 28, 11, 2.4)
  shaded(c, CREAM, '#ddc68e', () => box(c, -14, -25.5, 28, 4))
  c.fillStyle = INK
  c.font = "5.200px 'Dela Gothic One', sans-serif"
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('CAPS', 1.6, -29)
  circle(c, -10.3, -29.6, 1.3)
  c.fillStyle = Math.sin(t * 5) > -0.3 ? '#4fd15a' : '#2c6a34'
  c.fill()
  c.strokeStyle = INK
  c.lineWidth = 1.3
  c.beginPath()
  c.moveTo(-9, -14)
  for (let i = 1; i <= 6; i++) c.lineTo(-9 + i * 3, i % 2 ? -11.6 : -14)
  c.stroke()
}

function inkblot(c, t, sway) {
  const B = '#3b3f86'
  const D = '#262859'
  c.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const k = i - 3
    const w = Math.sin(t * 1.8 + i * 1.3) * 4 * sway
    c.strokeStyle = i % 2 ? D : B
    c.lineWidth = 6.5 - Math.abs(k) * 0.6
    c.beginPath()
    c.moveTo(k * 4, -18)
    c.bezierCurveTo(k * 8, -14, k * 9 + w, -2, k * 11 + w, k % 2 ? -5 : -1)
    c.stroke()
  }
  for (const side of [-1, 1]) {
    const w = Math.sin(t * 1.5 + side) * 4 * sway
    c.strokeStyle = B
    c.lineWidth = 5
    c.beginPath()
    c.moveTo(side * 12, -22)
    c.bezierCurveTo(side * 30, -18, side * 34, -38 + w, side * 25, -44 + w)
    c.stroke()
    c.fillStyle = '#f0a6b8'
    for (const [x, y] of [[27, -27], [30, -33], [28.5, -39]]) {
      circle(c, side * x, y + w * ((-y - 20) / 24), 1.2)
      c.fill()
    }
  }
  c.beginPath()
  c.moveTo(-15, -16)
  c.bezierCurveTo(-24, -40, -12, -50, 1, -62)
  c.bezierCurveTo(13, -49, 24, -40, 15, -16)
  c.quadraticCurveTo(0, -9, -15, -16)
  c.closePath()
  shaded(c, B, D, () => {
    c.beginPath()
    c.ellipse(15, -32, 12, 32, 0.12, 0, TAU)
  })
  c.beginPath()
  c.ellipse(-8, -46, 2, 6, 0.6, 0, TAU)
  c.fillStyle = '#7d82cf'
  c.fill()
  circle(c, -1, -31, 9)
  c.fillStyle = YELLOW
  c.fill()
  circle(c, -2.6, -30, 5.6)
  c.fillStyle = INK
  c.fill()
  circle(c, -5, -32.6, 1.7)
  c.fillStyle = CREAM
  c.fill()
  c.strokeStyle = D
  c.lineWidth = 2.6
  c.beginPath()
  c.moveTo(-11, -40)
  c.lineTo(7, -38)
  c.stroke()
}

export const MONSTER_ART = [
  { draw: typosaurus, tall: 64 },
  { draw: crabslock, tall: 54 },
  { draw: inkblot, tall: 64 },
]
