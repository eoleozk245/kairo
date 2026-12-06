import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, GlassCard, ProgressBar } from '../components/ui/index.jsx'
import CountUp from '../components/ui/CountUp.jsx'
import Icon from '../components/ui/Icon.jsx'
import { useProfile, timeZone } from '../context/ProfileContext.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import { useTimer } from '../context/TimerContext.jsx'
import { useReveal } from '../intro/reveal.js'
import { supabase } from '../lib/supabase.js'
import { MONTHS_LONG, WEEKDAYS_LETTER, WEEKDAYS_LONG, WEEKDAYS_SHORT, addDays, formatMinutes, formatShort, hhmm, isoDate, minutesOf, mondayOf, weekdayIndex } from '../lib/week.js'
import './dashboard.css'

const OTHER = '#6b7a90'
const dur = (sec) => formatMinutes(Math.floor(sec / 60))
const sumVals = (o) => Object.values(o).reduce((a, b) => a + b, 0)

export default function Dashboard() {
  const profile = useProfile()
  const { subjects } = useSubjects()
  const timer = useTimer()
  const [rows, setRows] = useState([]) // { day, subject_id, seconds } dos últimos 60 dias
  const [goals, setGoals] = useState([])
  const [blocks, setBlocks] = useState([])

  const now = new Date()
  const todayKey = isoDate(now)
  const todayIdx = weekdayIndex(now)

  useEffect(() => {
    if (!supabase) return
    supabase.rpc('daily_totals', { tz: timeZone(), days: 60 }).then(({ data }) => setRows(data ?? []))
    supabase
      .from('goals')
      .select('id, subject_id, type, target')
      .eq('type', 'weekly')
      .not('subject_id', 'is', null)
      .then(({ data }) => setGoals(data ?? []))
    supabase
      .from('schedule_blocks')
      .select('id, subject_id, weekday, start_time, end_time, topic, done_on')
      .eq('weekday', todayIdx)
      .order('start_time')
      .then(({ data }) => setBlocks(data ?? []))
  }, [todayIdx])

  // dia -> { total, bySubject }. O dia de hoje vem do cronômetro, que está sempre em dia.
  const days = useMemo(() => {
    const map = {}
    const put = (day, sid, sec) => {
      const d = (map[day] ??= { total: 0, by: {} })
      d.total += sec
      d.by[sid ?? 'other'] = (d.by[sid ?? 'other'] ?? 0) + sec
    }
    for (const r of rows) if (r.day !== todayKey) put(r.day, r.subject_id, Number(r.seconds))
    for (const [sid, sec] of Object.entries(timer.today)) put(todayKey, sid, sec)
    return map
  }, [rows, timer.today, todayKey])

  const monday = mondayOf(now)
  const weekKeys = Array.from({ length: todayIdx + 1 }, (_, i) => isoDate(addDays(monday, i)))
  const weekBySubject = {}
  let weekTotal = 0
  for (const k of weekKeys) {
    const d = days[k]
    if (!d) continue
    weekTotal += d.total
    for (const [sid, sec] of Object.entries(d.by)) weekBySubject[sid] = (weekBySubject[sid] ?? 0) + sec
  }
  const todayTotal = days[todayKey]?.total ?? 0
  const yesterday = days[isoDate(addDays(now, -1))]?.total ?? 0
  const diffMin = Math.round((todayTotal - yesterday) / 60)
  const vsYesterday = todayTotal === 0 && yesterday === 0 ? 'ainda sem estudo hoje' : diffMin === 0 ? 'igual a ontem' : `${diffMin > 0 ? '+' : '−'}${formatMinutes(Math.abs(diffMin))} vs. ontem`

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(now, i - 6)
    return { date: d, idx: weekdayIndex(d), sec: days[isoDate(d)]?.total ?? 0, today: i === 6 }
  })

  const hour = now.getHours()
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const dateLabel = `${WEEKDAYS_LONG[todayIdx]}, ${now.getDate()} de ${MONTHS_LONG[now.getMonth()]}`

  const goalMin = profile.weekly_goal_minutes ?? 0
  const weekPct = goalMin > 0 ? Math.round((weekTotal / 60 / goalMin) * 100) : 0

  const enemDays = profile.enem_date ? Math.ceil((new Date(`${profile.enem_date}T00:00:00`) - new Date(todayKey + 'T00:00:00')) / 86400000) : null
  const enemLabel = enemDays == null || enemDays < 0 ? 'Definir data do Enem' : enemDays === 0 ? 'O Enem é hoje!' : `Enem em ${enemDays} ${enemDays === 1 ? 'dia' : 'dias'}`

  const startButton = (
    <Link to="/cronometro" className="k-btn k-dash__start">
      <Icon name="play" size={16} />
      Iniciar estudo
    </Link>
  )

  return (
    <>
      <div className="k-dash__head">
        <div className="k-page-head">
          <h1 className="k-title">
            {greeting}, {profile.name}
          </h1>
          <p>
            {dateLabel}
            <span className="k-dash__tag"> · vamos fazer hoje valer a pena</span>
          </p>
        </div>
        <div className="k-dash__actions">
          <Link to="/enem" className="k-chip k-chip--green k-dash__enem">
            <Icon name="flag" size={14} />
            {enemLabel}
          </Link>
          {startButton}
        </div>
      </div>

      <div className="k-dash__stats">
        <Stat label="HOJE" sub={vsYesterday}>
          <CountUp value={Math.floor(todayTotal / 60)} format={formatMinutes} />
        </Stat>
        <Stat label="ESTA SEMANA" sub={`meta de ${formatMinutes(goalMin)}`}>
          <CountUp value={Math.floor(weekTotal / 60)} format={formatMinutes} />
        </Stat>
        <Stat label="SEQUÊNCIA" sub={profile.bestStreak ? `recorde: ${profile.bestStreak}${' '}dias` : 'estude hoje para começar'}>
          <CountUp value={profile.streak} format={(n) => `${n} ${n === 1 ? 'dia' : 'dias'}`} />
        </Stat>
        <Stat label="XP TOTAL" sub={`Nível ${profile.level}`}>
          <CountUp value={profile.xp} format={(n) => n.toLocaleString('pt-BR')} />
        </Stat>
      </div>

      <div className="k-dash__mobile-start">{startButton}</div>

      <div className="k-dash__mid">
        <HoursChart days={last7} />
        <Donut subjects={subjects} bySubject={weekBySubject} total={weekTotal} />
      </div>

      <div className="k-dash__bottom">
        <WeekGoal pct={weekPct} weekMin={Math.floor(weekTotal / 60)} goalMin={goalMin} subjects={subjects} goals={goals} bySubject={weekBySubject} />
        <TodayBlocks blocks={blocks} subjects={subjects} nowMin={now.getHours() * 60 + now.getMinutes()} todayKey={todayKey} />
      </div>
    </>
  )
}

function Stat({ label, sub, children }) {
  return (
    <GlassCard className="k-stat">
      <span className="k-label">{label}</span>
      <strong>{children}</strong>
      <small>{sub}</small>
    </GlassCard>
  )
}

function HoursChart({ days }) {
  const ref = useRef(null)
  const revealed = useReveal(ref)
  const max = Math.max(...days.map((d) => d.sec), 1)
  return (
    <GlassCard className="k-chart">
      <div className="k-chart__head">
        <h2>Horas por dia</h2>
        <span className="k-chip k-chart__chip">
          <span className="k-chart__long">Últimos 7 dias</span>
          <span className="k-chart__short">7 dias</span>
        </span>
      </div>
      <div className="k-chart__plot" ref={ref}>
        {days.map((d, i) => (
          <div key={i} className={`k-chart__col ${d.today ? 'is-today' : ''}`}>
            <span className="k-chart__val">{formatShort(d.sec)}</span>
            <div className="k-chart__track">
              <div className="k-chart__bar" style={{ height: revealed ? `${Math.max(d.sec > 0 ? 6 : 4, (d.sec / max) * 100)}%` : '0%', transitionDelay: `${i * 60}ms` }} />
            </div>
            <span className="k-chart__day">
              <span className="k-chart__d-long">{WEEKDAYS_SHORT[d.idx][0] + WEEKDAYS_SHORT[d.idx].slice(1).toLowerCase()}</span>
              <span className="k-chart__d-short">{WEEKDAYS_LETTER[d.idx]}</span>
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}

function Donut({ subjects, bySubject, total }) {
  const ref = useRef(null)
  const revealed = useReveal(ref)
  const entries = Object.entries(bySubject)
    .filter(([, sec]) => sec > 0)
    .map(([id, sec]) => {
      const s = subjects.find((x) => x.id === id)
      return { id, name: s?.name ?? 'Outras', color: s?.color ?? OTHER, sec, known: !!s }
    })
    .sort((a, b) => b.sec - a.sec)
  const top = entries.filter((e) => e.known).slice(0, 4)
  const restSec = total - top.reduce((n, e) => n + e.sec, 0)
  const parts = restSec > 0 ? [...top, { id: 'other', name: 'Outras', color: OTHER, sec: restSec }] : top

  const R = 54
  const C = 2 * Math.PI * R
  let offset = 0
  return (
    <GlassCard className="k-donut">
      <h2>Tempo por matéria</h2>
      <div className="k-donut__body" ref={ref}>
        <div className="k-donut__ring">
          <svg viewBox="0 0 140 140" aria-hidden="true">
            <circle cx="70" cy="70" r={R} fill="none" stroke="var(--track)" strokeWidth="16" />
            {parts.map((p) => {
              const len = (p.sec / total) * C
              const gap = parts.length > 1 ? 3 : 0
              const el = (
                <circle key={p.id} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="16" strokeDasharray={`${revealed ? Math.max(len - gap, 0) : 0} ${C}`} strokeDashoffset={-offset} style={{ transition: 'stroke-dasharray 1s var(--ease)' }} />
              )
              offset += len
              return el
            })}
          </svg>
          <strong>{formatShort(total)}</strong>
        </div>
        <ul className="k-donut__legend">
          {parts.length === 0 && <li className="k-donut__empty">Estude para ver a divisão da semana.</li>}
          {parts.map((p) => (
            <li key={p.id}>
              <i style={{ background: p.color }} />
              <span>{p.name}</span>
              <b>{Math.round((p.sec / total) * 100)}%</b>
            </li>
          ))}
        </ul>
      </div>
    </GlassCard>
  )
}

function WeekGoal({ pct, weekMin, goalMin, subjects, goals, bySubject }) {
  const ref = useRef(null)
  const revealed = useReveal(ref)
  // metas semanais por matéria (alvo em minutos); sem metas, mostra as matérias mais estudadas
  let rows = goals
    .map((g) => ({ s: subjects.find((x) => x.id === g.subject_id), sec: bySubject[g.subject_id] ?? 0, targetMin: Number(g.target) }))
    .filter((r) => r.s)
    .slice(0, 3)
  const hasGoals = rows.length > 0
  if (!hasGoals) {
    const top = Object.entries(bySubject)
      .filter(([id, sec]) => sec > 0 && subjects.some((s) => s.id === id))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
    const max = top[0]?.[1] ?? 1
    rows = top.map(([id, sec]) => ({ s: subjects.find((x) => x.id === id), sec, targetMin: null, ratio: sec / max }))
  }
  return (
    <GlassCard className="k-goal">
      <div className="k-goal__head">
        <h2>Meta da semana</h2>
        <b>{pct}%</b>
      </div>
      <p className="k-goal__big">
        <strong>{formatMinutes(weekMin)}</strong> <span>de {formatMinutes(goalMin)}</span>
      </p>
      <div ref={ref}>
        <ProgressBar value={revealed ? Math.min(1, pct / 100) : 0} height={10} />
      </div>
      <div className="k-goal__rows">
        {rows.map((r) => (
          <div key={r.s.id} className="k-goal__row">
            <div>
              <span>{r.s.name}</span>
              <b>{r.targetMin != null ? `${dur(r.sec)} / ${formatMinutes(r.targetMin)}` : dur(r.sec)}</b>
            </div>
            <ProgressBar value={revealed ? (r.targetMin ? Math.min(1, r.sec / 60 / r.targetMin) : r.ratio) : 0} color={r.s.color} height={6} />
          </div>
        ))}
        {rows.length === 0 && <p className="k-empty">Quando você estudar, as matérias da semana aparecem aqui.</p>}
        {!hasGoals && rows.length > 0 && (
          <Link to="/metas" className="k-goal__link">
            Definir metas por matéria
          </Link>
        )}
      </div>
    </GlassCard>
  )
}

function TodayBlocks({ blocks, subjects, nowMin, todayKey }) {
  return (
    <GlassCard className="k-today">
      <div className="k-goal__head">
        <h2>Hoje no cronograma</h2>
        <Link to="/cronograma" className="k-today__link">
          Ver semana
        </Link>
      </div>
      <div className="k-today__list">
        {blocks.map((b) => {
          const s = subjects.find((x) => x.id === b.subject_id)
          const done = b.done_on === todayKey
          const live = !done && nowMin >= minutesOf(b.start_time) && nowMin < minutesOf(b.end_time)
          const title = s?.name ?? (b.topic || 'Bloco')
          return (
            <div key={b.id} className="k-today__row">
              <time>{hhmm(b.start_time)}</time>
              <i style={{ background: s?.color ?? 'var(--green)' }} />
              <div>
                <strong>{title}</strong>
                {s && b.topic && <span>{b.topic}</span>}
              </div>
              <span className={`k-today__pill ${live ? 'is-live' : ''}`}>{done ? 'Concluído' : live ? 'Em andamento' : 'Agendado'}</span>
            </div>
          )
        })}
        {blocks.length === 0 && <p className="k-empty">Nada planejado para hoje. Adicione blocos no Cronograma.</p>}
      </div>
    </GlassCard>
  )
}
