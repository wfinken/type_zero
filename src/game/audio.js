// Every sound is synthesised, so there is nothing to download.
let ctx = null
let out = null
let noise = null
let enabled = true

export function setSound(on) {
  enabled = on
}

// Browsers only allow audio after a click or key press, so call this from one.
export function unlockAudio() {
  if (!enabled) return
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      out = ctx.createDynamicsCompressor()
      const gain = ctx.createGain()
      gain.gain.value = 0.5
      out.connect(gain).connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  } catch {
    ctx = null
  }
}

function envelope(gain, at, length) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  g.connect(out)
  return g
}

function tone(from, to, length, { type = 'square', gain = 0.15, delay = 0 } = {}) {
  const at = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + length)
  osc.connect(envelope(gain, at, length))
  osc.start(at)
  osc.stop(at + length)
}

function burst(from, to, length, { type = 'lowpass', gain = 0.3, delay = 0 } = {}) {
  const at = ctx.currentTime + delay
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + length)
  src.connect(filter).connect(envelope(gain, at, length))
  src.start(at)
  src.stop(at + length)
}

const bell = (delay = 0, gain = 0.2) => {
  tone(2093, 2080, 0.9, { type: 'sine', gain, delay })
  tone(5274, 5250, 0.4, { type: 'sine', gain: gain / 3, delay })
}

const SOUNDS = {
  hit: () => {
    burst(3200 + Math.random() * 900, 900, 0.035, { type: 'bandpass', gain: 0.55 })
    tone(190, 90, 0.04, { type: 'triangle', gain: 0.25 })
  },
  miss: () => tone(130, 85, 0.16, { type: 'sawtooth', gain: 0.12 }),
  kill: () => {
    burst(2400, 120, 0.28, { gain: 0.4 })
    tone(420, 70, 0.2, { gain: 0.08 })
  },
  power: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.14, { type: 'triangle', gain: 0.18, delay: i * 0.06 })),
  streak: () => bell(0, 0.12),
  ready: () => { bell(0, 0.16); bell(0.12, 0.16) },
  breach: () => {
    burst(900, 45, 0.8, { gain: 0.8 })
    tone(110, 32, 0.6, { type: 'sine', gain: 0.5 })
  },
  blocked: () => tone(300, 900, 0.3, { type: 'sine', gain: 0.2 }),
  boss: () => {
    tone(95, 48, 1.1, { type: 'sawtooth', gain: 0.35 })
    tone(142, 61, 1, { type: 'sawtooth', gain: 0.2, delay: 0.06 })
    burst(700, 150, 1, { gain: 0.25 })
  },
  bossHit: () => tone(170, 60, 0.5, { type: 'sawtooth', gain: 0.3 }),
  bossDown: () => {
    tone(150, 28, 1.3, { type: 'sawtooth', gain: 0.35 })
    burst(1500, 50, 1.2, { gain: 0.6, delay: 0.1 })
  },
  carriage: () => {
    burst(500, 5000, 0.35, { type: 'bandpass', gain: 0.8 })
    bell(0.33, 0.3)
  },
  night: () => [196, 262, 330].forEach((f, i) => tone(f, f, 0.3, { gain: 0.07, delay: i * 0.12 })),
  over: () => [262, 247, 220, 165].forEach((f, i) => tone(f, f * 0.98, 0.4, { type: 'sawtooth', gain: 0.12, delay: 0.3 + i * 0.25 })),
}

export function play(name) {
  if (!enabled || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return
  SOUNDS[name]()
}
