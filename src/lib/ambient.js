// Sons ambiente gerados por código (Web Audio): sem arquivos de áudio e sem direitos autorais.
// Tudo é ruído filtrado + pequenos eventos aleatórios (gotas, estalos, pássaros...).

export const SOUNDS = [
  { id: 'rain', label: 'Chuva' },
  { id: 'forest', label: 'Floresta' },
  { id: 'white', label: 'Ruído branco' },
  { id: 'sea', label: 'Ondas do mar' },
  { id: 'fire', label: 'Lareira' },
  { id: 'coffee', label: 'Cafeteira' },
]

const VOLUME_KEY = 'kairo:volume'
const rand = (a, b) => a + Math.random() * (b - a)

/* ---------- Ruído ---------- */

// Buffer de ruído que "fecha o laço" sem estalo (mistura o final com o começo)
function noiseBuffer(ctx, type, seconds = 6) {
  const rate = ctx.sampleRate
  const len = Math.floor(seconds * rate)
  const fade = Math.floor(0.25 * rate)
  const raw = new Float32Array(len + fade)
  let last = 0
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < raw.length; i++) {
    const w = Math.random() * 2 - 1
    if (type === 'white') raw[i] = w
    else if (type === 'brown') {
      last = (last + 0.02 * w) / 1.02
      raw[i] = last * 3.5
    } else {
      // rosa (Paul Kellet)
      b0 = 0.99886 * b0 + w * 0.0555179
      b1 = 0.99332 * b1 + w * 0.0750759
      b2 = 0.969 * b2 + w * 0.153852
      b3 = 0.8665 * b3 + w * 0.3104856
      b4 = 0.55 * b4 + w * 0.5329522
      b5 = -0.7616 * b5 - w * 0.016898
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
      b6 = w * 0.115926
    }
  }
  const buf = ctx.createBuffer(1, len, rate)
  const out = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    out[i] = i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i]
  }
  return buf
}

function makeToolkit(ctx) {
  const buffers = {}
  const sources = []
  const timers = []
  const nodes = []

  const buf = (type) => (buffers[type] ??= noiseBuffer(ctx, type))
  const keep = (n) => (nodes.push(n), n)

  return {
    // fonte de ruído em laço, começando num ponto aleatório
    loop(type) {
      const s = ctx.createBufferSource()
      s.buffer = buf(type)
      s.loop = true
      s.start(0, Math.random() * s.buffer.duration)
      sources.push(s)
      return s
    },
    filter(type, freq, q = 0.7) {
      const f = keep(ctx.createBiquadFilter())
      f.type = type
      f.frequency.value = freq
      f.Q.value = q
      return f
    },
    gain(v) {
      const g = keep(ctx.createGain())
      g.gain.value = v
      return g
    },
    // oscilador lento (LFO) ligado a um parâmetro: param = base + onda * depth
    lfo(freq, depth, param, startAt = 0) {
      const o = ctx.createOscillator()
      o.frequency.value = freq
      const g = keep(ctx.createGain())
      g.gain.value = depth
      o.connect(g).connect(param)
      o.start(ctx.currentTime + startAt)
      sources.push(o)
      return o
    },
    // um estalo/gota: pedaço curtinho de ruído com envelope
    burst(type, { at = ctx.currentTime, dur = 0.03, peak = 0.2, filterType = 'bandpass', freq = 3000, q = 4, out }) {
      const s = ctx.createBufferSource()
      s.buffer = buf(type)
      const f = ctx.createBiquadFilter()
      f.type = filterType
      f.frequency.value = freq
      f.Q.value = q
      const g = ctx.createGain()
      g.gain.setValueAtTime(peak, at)
      g.gain.exponentialRampToValueAtTime(0.0008, at + dur)
      s.connect(f).connect(g).connect(out)
      s.start(at, Math.random() * (s.buffer.duration - 0.2), dur + 0.02)
      s.onended = () => g.disconnect()
    },
    tone(freq, { at = ctx.currentTime, dur = 0.2, peak = 0.1, to = freq, out, type = 'sine' }) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.setValueAtTime(freq, at)
      o.frequency.exponentialRampToValueAtTime(Math.max(to, 20), at + dur)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.02, dur / 3))
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
      o.connect(g).connect(out)
      o.start(at)
      o.stop(at + dur + 0.05)
      o.onended = () => g.disconnect()
    },
    // chama fn em intervalos aleatórios (ms)
    every(fn, minMs, maxMs) {
      let stopped = false
      let t
      const loop = () => {
        if (stopped) return
        fn()
        t = setTimeout(loop, rand(minMs, maxMs))
      }
      t = setTimeout(loop, rand(0, minMs))
      timers.push(() => {
        stopped = true
        clearTimeout(t)
      })
    },
    stopAll() {
      timers.forEach((s) => s())
      sources.forEach((s) => {
        try {
          s.stop()
        } catch {
          /* já parou */
        }
      })
      nodes.forEach((n) => {
        try {
          n.disconnect()
        } catch {
          /* já desconectado */
        }
      })
    },
  }
}

/* ---------- Os 6 sons ---------- */

const BUILDERS = {
  // chuva: ruído rosa + gotas agudas + um fundo grave distante
  rain(k, out) {
    k.loop('pink').connect(k.filter('highpass', 450)).connect(k.filter('lowpass', 9000)).connect(k.gain(0.5)).connect(out)
    k.loop('brown').connect(k.filter('lowpass', 260)).connect(k.gain(0.3)).connect(out)
    k.every(() => k.burst('white', { dur: rand(0.012, 0.035), peak: rand(0.05, 0.2), freq: rand(1800, 6500), q: 5, out }), 14, 45)
  },

  // floresta: vento nas folhas + pássaros
  forest(k, out) {
    const wind = k.gain(0.16)
    k.loop('pink').connect(k.filter('lowpass', 1100)).connect(wind).connect(out)
    k.lfo(0.07, 0.09, wind.gain)
    k.loop('pink').connect(k.filter('bandpass', 3500, 0.5)).connect(k.gain(0.025)).connect(out)
    // pássaros: sequências de 2 a 5 notas que sobem
    k.every(() => {
      const t0 = rand(0, 0.3) + out.context.currentTime
      const base = rand(2200, 4200)
      const notes = Math.floor(rand(2, 6))
      const gap = rand(0.1, 0.17)
      for (let i = 0; i < notes; i++) {
        const f = base * (1 + (i % 2) * 0.12)
        k.tone(f, { at: t0 + i * gap, dur: rand(0.07, 0.13), to: f * rand(1.15, 1.5), peak: rand(0.03, 0.06), out })
      }
    }, 2200, 7500)
    // um pássaro mais grave, bem de vez em quando
    k.every(() => {
      const t0 = out.context.currentTime + rand(0, 0.5)
      k.tone(1400, { at: t0, dur: 0.35, to: 900, peak: 0.035, out })
      k.tone(1250, { at: t0 + 0.45, dur: 0.3, to: 850, peak: 0.03, out })
    }, 9000, 20000)
  },

  // ruído branco puro, só suavizado nos agudos
  white(k, out) {
    k.loop('white').connect(k.filter('lowpass', 14000)).connect(k.gain(0.2)).connect(out)
  },

  // ondas: ruído que sobe e desce devagar (volume e brilho juntos) + espuma
  sea(k, out) {
    const body = k.gain(0.38)
    const lp = k.filter('lowpass', 700)
    k.loop('pink').connect(lp).connect(body).connect(out)
    k.lfo(0.11, 0.3, body.gain)
    k.lfo(0.11, 650, lp.frequency)
    k.lfo(0.047, 0.1, body.gain) // uma segunda onda mais lenta, para não repetir igual
    const foam = k.gain(0.05)
    k.loop('white').connect(k.filter('highpass', 2200)).connect(foam).connect(out)
    k.lfo(0.11, 0.05, foam.gain, 0.9) // a espuma chega um pouco depois da onda
    k.loop('brown').connect(k.filter('lowpass', 180)).connect(k.gain(0.28)).connect(out)
  },

  // lareira: rugido grave + estalos
  fire(k, out) {
    const roar = k.gain(0.42)
    k.loop('brown').connect(k.filter('lowpass', 420)).connect(roar).connect(out)
    k.lfo(0.19, 0.1, roar.gain)
    k.loop('pink').connect(k.filter('highpass', 3200)).connect(k.gain(0.025)).connect(out)
    k.every(() => {
      const n = Math.random() < 0.3 ? Math.floor(rand(2, 5)) : 1
      for (let i = 0; i < n; i++) {
        const big = Math.random() < 0.12
        k.burst('white', {
          at: out.context.currentTime + i * rand(0.02, 0.09),
          dur: big ? rand(0.02, 0.05) : rand(0.004, 0.018),
          peak: big ? rand(0.4, 0.7) : rand(0.08, 0.3),
          freq: rand(900, 4200),
          q: rand(0.8, 2.5),
          out,
        })
      }
    }, 40, 260)
  },

  // cafeteria: murmúrio de vozes + xícaras + a máquina de vez em quando
  coffee(k, out) {
    for (const [freq, rate, startAt] of [[360, 0.13, 0], [720, 0.21, 1.3], [1150, 0.09, 2.1]]) {
      const g = k.gain(0.17)
      k.loop('pink').connect(k.filter('bandpass', freq, 0.8)).connect(g).connect(out)
      k.lfo(rate, 0.07, g.gain, startAt)
    }
    k.loop('brown').connect(k.filter('lowpass', 150)).connect(k.gain(0.12)).connect(out)
    // tilintar de xícaras e colheres
    k.every(() => {
      const t0 = out.context.currentTime
      const n = Math.random() < 0.4 ? 2 : 1
      for (let i = 0; i < n; i++) {
        const f = rand(2800, 5200)
        const at = t0 + i * rand(0.08, 0.25)
        k.tone(f, { at, dur: rand(0.25, 0.5), to: f * 0.995, peak: rand(0.025, 0.05), out })
        k.tone(f * 1.51, { at, dur: rand(0.15, 0.3), to: f * 1.5, peak: 0.02, out })
      }
    }, 4000, 11000)
    // vapor da máquina de café
    k.every(() => {
      const t0 = out.context.currentTime
      const s = out.context.createBufferSource()
      s.buffer = noiseBuffer(out.context, 'white', 2)
      const f = out.context.createBiquadFilter()
      f.type = 'highpass'
      f.frequency.value = 3200
      const g = out.context.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.5)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.7)
      s.connect(f).connect(g).connect(out)
      s.start(t0, 0, 1.8)
      s.onended = () => g.disconnect()
    }, 22000, 50000)
  },
}

// Ajuste fino: deixa os 6 sons mais ou menos no mesmo volume (medido no navegador)
const LEVEL = { rain: 1, forest: 1.9, white: 1, sea: 0.9, fire: 1, coffee: 2.4 }

/* ---------- Motor (um só som por vez) ---------- */

let ctx = null
let master = null
let active = null // { id, bus, kit }
let state = { current: null, volume: readVolume() }
const listeners = new Set()

function readVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY))
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.6
  } catch {
    return 0.6
  }
}

function emit(patch) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn))
export const getState = () => state

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = curve(state.volume)
    master.connect(ctx.destination)
    // iPhone: toca mesmo com o botão lateral no silencioso (Safari 17+)
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'
    } catch {
      /* sem suporte */
    }
  }
  return ctx
}

// o volume do slider (0 a 1) vira um ganho com curva, que soa mais natural
const curve = (v) => v * v * 0.9

// Precisa ser chamado dentro de um toque/clique (regra dos navegadores, principalmente iPhone)
export async function unlock() {
  const c = getCtx()
  if (c.state === 'suspended') await c.resume()
}

export async function play(id) {
  if (!BUILDERS[id]) return
  await unlock()
  stop(false)
  const c = getCtx()
  const bus = c.createGain()
  bus.gain.setValueAtTime(0.0001, c.currentTime)
  bus.gain.exponentialRampToValueAtTime(LEVEL[id] ?? 1, c.currentTime + 1.2) // entra suave
  bus.connect(master)
  const kit = makeToolkit(c)
  BUILDERS[id](kit, bus)
  active = { id, bus, kit }
  emit({ current: id })
}

export function stop(announce = true) {
  if (active) {
    const { bus, kit } = active
    const c = ctx
    bus.gain.cancelScheduledValues(c.currentTime)
    bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0001), c.currentTime)
    bus.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5)
    setTimeout(() => {
      kit.stopAll()
      bus.disconnect()
    }, 600)
    active = null
  }
  if (announce) emit({ current: null })
}

export function setVolume(v) {
  const vol = Math.min(1, Math.max(0, v))
  try {
    localStorage.setItem(VOLUME_KEY, String(vol))
  } catch {
    /* sem armazenamento */
  }
  if (master) master.gain.setTargetAtTime(curve(vol), ctx.currentTime, 0.05)
  emit({ volume: vol })
}

// Sinal de fim de fase do Pomodoro (independe do volume do ambiente)
export async function chime() {
  if (!ctx || ctx.state !== 'running') return // só toca se o áudio já foi liberado por um toque
  const t = ctx.currentTime
  for (const [i, f] of [660, 880, 1320].entries()) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t + i * 0.18)
    g.gain.exponentialRampToValueAtTime(0.22, t + i * 0.18 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.7)
    o.connect(g).connect(ctx.destination)
    o.start(t + i * 0.18)
    o.stop(t + i * 0.18 + 0.75)
  }
}

// Só para testes: monta um som num contexto qualquer
export function _build(id, context, out) {
  const kit = makeToolkit(context)
  BUILDERS[id](kit, out)
  return kit
}
