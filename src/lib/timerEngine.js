// Regras do cronômetro, em funções puras (sem React, sem relógio escondido).
// Toda função recebe o estado e o "agora" e devolve { timer, events }.
// O tempo é calculado por carimbos (runStart), então continua certo mesmo com a tela bloqueada.

export const MIN_RECORD_SECONDS = 30 // sessões menores que isso não são gravadas
export const OVERDUE_MS = 10 * 60 * 1000 // se passou mais que isso do fim da fase, pausa em vez de seguir
export const DEFAULT_POMODORO = { focus: 25, short: 5, long: 15, cycles: 4 }

export const initialTimer = () => ({
  mode: 'pomodoro', // 'pomodoro' | 'free'
  subjectId: null,
  phase: 'focus', // 'focus' | 'short' | 'long'
  cycle: 1,
  status: 'idle', // 'idle' | 'running' | 'paused'
  accumMs: 0, // tempo já corrido na fase (sem o trecho em andamento)
  runStart: null, // quando o trecho atual começou a rodar
  sessionStart: null, // quando o estudo atual começou (ISO)
})

const iso = (ms) => new Date(ms).toISOString()
const isStudy = (t) => t.mode === 'free' || t.phase === 'focus'

export const phaseMs = (t, s) => (t.mode === 'free' ? Infinity : (t.phase === 'focus' ? s.focus : t.phase === 'short' ? s.short : s.long) * 60000)
export const elapsedMs = (t, now) => t.accumMs + (t.status === 'running' ? Math.max(0, now - t.runStart) : 0)

function sessionEvent(t, endMs, seconds, completed) {
  const secs = Math.floor(seconds)
  if (!isStudy(t) || secs < MIN_RECORD_SECONDS || !t.subjectId) return []
  return [{ type: 'session', subjectId: t.subjectId, startedAt: t.sessionStart ?? iso(endMs - secs * 1000), endedAt: iso(endMs), seconds: secs, mode: t.mode, completed }]
}

function nextPhase(t, s) {
  if (t.phase === 'focus') return { phase: t.cycle >= s.cycles ? 'long' : 'short', cycle: t.cycle }
  return { phase: 'focus', cycle: t.phase === 'long' ? 1 : t.cycle + 1 }
}

export function start(t, now) {
  if (t.status === 'running') return { timer: t, events: [] }
  return { timer: { ...t, status: 'running', runStart: now, sessionStart: isStudy(t) ? (t.sessionStart ?? iso(now)) : null }, events: [] }
}

export function pause(t, now) {
  if (t.status !== 'running') return { timer: t, events: [] }
  return { timer: { ...t, status: 'paused', accumMs: elapsedMs(t, now), runStart: null }, events: [] }
}

// Volta a fase para o começo. save=true grava o que já foi estudado antes de zerar.
export function reset(t, now, save = true) {
  const events = save ? sessionEvent(t, now, elapsedMs(t, now) / 1000, false) : []
  return { timer: { ...t, status: 'idle', accumMs: 0, runStart: null, sessionStart: null }, events }
}

// Pomodoro: pula para a próxima fase (gravando o foco parcial, sem bônus de ciclo)
export function skip(t, now, s) {
  if (t.mode !== 'pomodoro') return { timer: t, events: [] }
  const events = sessionEvent(t, now, elapsedMs(t, now) / 1000, false)
  const np = nextPhase(t, s)
  const running = t.status === 'running'
  return { timer: { ...t, ...np, accumMs: 0, runStart: running ? now : null, status: running ? 'running' : 'idle', sessionStart: running && np.phase === 'focus' ? iso(now) : null }, events }
}

// Passa o tempo: se uma fase do Pomodoro acabou, grava, troca de fase e toca o sinal
export function advance(t, now, s) {
  const events = []
  if (t.status !== 'running' || t.mode !== 'pomodoro') return { timer: t, events }
  let cur = t
  for (let guard = 0; guard < 50; guard++) {
    const D = phaseMs(cur, s)
    if (elapsedMs(cur, now) < D) break
    const end = cur.runStart + (D - cur.accumMs)
    if (cur.phase === 'focus') events.push(...sessionEvent(cur, end, D / 1000, true))
    events.push({ type: 'chime' })
    const np = nextPhase(cur, s)
    if (now - end > OVERDUE_MS) {
      // a pessoa saiu: não conta o tempo que passou, espera ela voltar
      cur = { ...cur, ...np, status: 'paused', accumMs: 0, runStart: null, sessionStart: null }
      break
    }
    cur = { ...cur, ...np, accumMs: 0, runStart: end, sessionStart: np.phase === 'focus' ? iso(end) : null }
  }
  return { timer: cur, events }
}

export function setMode(t, mode) {
  if (t.status !== 'idle' || t.mode === mode) return { timer: t, events: [] }
  return { timer: { ...initialTimer(), subjectId: t.subjectId, mode }, events: [] }
}

export const setSubject = (t, subjectId) => ({ timer: { ...t, subjectId }, events: [] })

// Só dá para trocar de matéria se não houver estudo em andamento
export const canChangeSubject = (t, now) => !isStudy(t) || t.status === 'idle' || elapsedMs(t, now) === 0

/* ---------- Formatação ---------- */

export function formatClock(ms, withHours = false) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return withHours || h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

// 4800 s -> "1h 20min", 3000 s -> "50min", 0 -> "0min"
export function formatStudy(seconds) {
  const min = Math.floor(seconds / 60)
  const h = Math.floor(min / 60)
  return h > 0 ? `${h}h ${String(min % 60).padStart(2, '0')}min` : `${min}min`
}
