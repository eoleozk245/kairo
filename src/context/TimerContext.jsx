import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { syncAchievements } from '../lib/rewards.js'
import * as ambient from '../lib/ambient.js'
import * as engine from '../lib/timerEngine.js'
import { useAuth } from './AuthContext.jsx'
import { useProfile } from './ProfileContext.jsx'
import { useSubjects } from './SubjectsContext.jsx'

const TimerContext = createContext(null)

const timerKey = (uid) => `kairo:timer:${uid}`
const pendingKey = (uid) => `kairo:pending:${uid}`
const XP_PER_CYCLE = 10 // bônus por ciclo de Pomodoro concluído (1 XP por minuto estudado já vem do tempo)

const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* sem armazenamento: o cronômetro continua, só não sobrevive a recarregar */
  }
}

const startOfTodayISO = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

export function TimerProvider({ children }) {
  const { user } = useAuth()
  const { preferences, refresh } = useProfile()
  const { subjects } = useSubjects()
  const uid = user.id

  const settings = useMemo(() => ({ ...engine.DEFAULT_POMODORO, ...(preferences?.pomodoro ?? {}) }), [preferences])
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const [timer, setTimer] = useState(() => ({ ...engine.initialTimer(), ...readJSON(timerKey(uid), {}) }))
  const timerRef = useRef(timer)
  const [today, setToday] = useState({}) // matéria -> segundos estudados hoje (já gravados)
  const [saveError, setSaveError] = useState(false)
  const flushing = useRef(false)

  const commit = useCallback(
    (next) => {
      timerRef.current = next
      setTimer(next)
      writeJSON(timerKey(uid), next)
    },
    [uid],
  )

  /* ---------- Gravação das sessões (com fila, para não perder nada se cair a internet) ---------- */

  const reloadToday = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('study_sessions').select('subject_id, duration_seconds').gte('started_at', startOfTodayISO())
    const sum = {}
    for (const r of data ?? []) if (r.subject_id) sum[r.subject_id] = (sum[r.subject_id] ?? 0) + r.duration_seconds
    setToday(sum)
  }, [])

  const flush = useCallback(async () => {
    if (flushing.current || !supabase) return
    flushing.current = true
    let wrote = false
    try {
      const queue = readJSON(pendingKey(uid), [])
      while (queue.length) {
        const item = queue[0]
        // ids gerados no aparelho: se a resposta se perder e tentarmos de novo, não duplica (23505 = já existe)
        if (!item.sessionSaved) {
          const { error } = await supabase.from('study_sessions').insert(item.session)
          if (error && error.code !== '23505') throw error
          item.sessionSaved = true
          writeJSON(pendingKey(uid), queue)
        }
        if (item.xp.length) {
          const { error } = await supabase.from('xp_events').insert(item.xp)
          if (error && error.code !== '23505') throw error
        }
        queue.shift()
        writeJSON(pendingKey(uid), queue)
        wrote = true
      }
      setSaveError(false)
    } catch (e) {
      console.error('Não foi possível gravar a sessão agora, vou tentar de novo', e?.message)
      setSaveError(true)
    } finally {
      flushing.current = false
      if (wrote) {
        await reloadToday()
        await syncAchievements() // pode abrir conquistas (ex.: Primeira hora)
        refresh()
      }
    }
  }, [uid, reloadToday, refresh])

  const enqueue = useCallback(
    (ev) => {
      const id = crypto.randomUUID()
      const xp = []
      const minutes = Math.floor(ev.seconds / 60)
      if (minutes > 0) xp.push({ id: crypto.randomUUID(), user_id: uid, reason: 'Tempo de estudo', points: minutes })
      if (ev.completed && ev.mode === 'pomodoro') xp.push({ id: crypto.randomUUID(), user_id: uid, reason: 'Ciclo de Pomodoro concluído', points: XP_PER_CYCLE })
      const session = { id, user_id: uid, subject_id: ev.subjectId, started_at: ev.startedAt, ended_at: ev.endedAt, duration_seconds: ev.seconds, mode: ev.mode }
      writeJSON(pendingKey(uid), [...readJSON(pendingKey(uid), []), { session, xp, sessionSaved: false }])
      flush()
    },
    [uid, flush],
  )

  const handle = useCallback(
    (events) => {
      let chimed = false
      for (const e of events) {
        if (e.type === 'session') enqueue(e)
        else if (e.type === 'chime' && !chimed) {
          chimed = true
          ambient.chime()
        }
      }
    },
    [enqueue],
  )

  // Aplica uma ação do motor ao estado atual
  const act = useCallback(
    (fn) => {
      const { timer: next, events } = fn(timerRef.current, Date.now(), settingsRef.current)
      if (next !== timerRef.current) commit(next)
      handle(events)
    },
    [commit, handle],
  )

  /* ---------- Relógio ---------- */

  useEffect(() => {
    reloadToday()
    flush() // tenta enviar o que ficou pendente de antes
    act(engine.advance) // se a página ficou fechada, resolve o que já passou
    const iv = setInterval(() => {
      const t = timerRef.current
      if (t.status === 'running') {
        act(engine.advance)
        const left = engine.phaseMs(timerRef.current, settingsRef.current) - engine.elapsedMs(timerRef.current, Date.now())
        document.title = `${engine.formatClock(Number.isFinite(left) ? left : engine.elapsedMs(timerRef.current, Date.now()))} · Kairo`
      } else if (document.title !== 'Kairo') document.title = 'Kairo'
    }, 500)
    const onVisible = () => {
      if (document.visibilityState === 'visible') act(engine.advance)
    }
    window.addEventListener('online', flush)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(iv)
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', onVisible)
      document.title = 'Kairo'
    }
  }, [act, flush, reloadToday])

  // Mantém a tela do celular acesa enquanto roda (quando o navegador permite)
  useEffect(() => {
    if (timer.status !== 'running' || !('wakeLock' in navigator)) return
    let lock
    let cancelled = false
    navigator.wakeLock
      .request('screen')
      .then((l) => (cancelled ? l.release() : (lock = l)))
      .catch(() => {})
    return () => {
      cancelled = true
      lock?.release().catch(() => {})
    }
  }, [timer.status])

  // Matéria padrão: a primeira, se a guardada não existe mais
  useEffect(() => {
    if (!subjects.length) return
    if (!subjects.some((s) => s.id === timerRef.current.subjectId)) act((t) => engine.setSubject(t, subjects[0].id))
  }, [subjects, act])

  /* ---------- Ações da tela ---------- */

  const actions = useMemo(
    () => ({
      start: () => {
        ambient.unlock().catch(() => {}) // libera o som dentro do toque
        act(engine.start)
      },
      pause: () => act(engine.pause),
      reset: (save = true) => act((t, now) => engine.reset(t, now, save)),
      skip: () => act(engine.skip),
      setMode: (mode) => act((t) => engine.setMode(t, mode)),
      setSubject: (id) => act((t, now) => (engine.canChangeSubject(t, now) ? engine.setSubject(t, id) : { timer: t, events: [] })),
    }),
    [act],
  )

  const value = useMemo(() => ({ timer, settings, today, saveError, retrySave: flush, ...actions }), [timer, settings, today, saveError, flush, actions])
  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>
}

export const useTimer = () => useContext(TimerContext)

// Valores que mudam a cada instante (só quem desenha o relógio precisa disto)
export function useTimerView() {
  const { timer, settings } = useTimer()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    if (timer.status !== 'running') return
    const iv = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(iv)
  }, [timer.status, timer.runStart, timer.accumMs])

  const elapsed = engine.elapsedMs(timer, now)
  const total = engine.phaseMs(timer, settings)
  const free = timer.mode === 'free'
  return {
    now,
    elapsed,
    total,
    free,
    // pomodoro: o que falta; livre: o que passou
    displayMs: free ? elapsed : Math.max(0, total - elapsed),
    // o arco do anel: pomodoro = parte que falta; livre = volta de 1 hora
    progress: free ? (elapsed % 3600000) / 3600000 : Math.max(0, 1 - elapsed / total),
  }
}
