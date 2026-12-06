import { useEffect, useMemo, useState } from 'react'
import { Button, GlassCard, ProgressBar } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import Modal from '../components/ui/Modal.jsx'
import { timeZone, useProfile } from '../context/ProfileContext.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import { syncAchievements } from '../lib/rewards.js'
import { supabase } from '../lib/supabase.js'
import { toast } from '../lib/toast.js'
import { MONTHS_LONG, addDays, formatShort, isoDate, parseDate, shortDate } from '../lib/week.js'
import './enem.css'

// Áreas do Enem e as matérias que entram em cada uma
const AREAS = [
  { id: 'natureza', name: 'Ciências da Natureza', color: 'var(--green)', subjects: ['biologia', 'física', 'fisica', 'química', 'quimica'] },
  { id: 'mat', name: 'Matemática', color: 'var(--lime)', subjects: ['matemática', 'matematica'] },
  { id: 'ling', name: 'Linguagens', color: 'var(--mint)', subjects: ['português', 'portugues'] },
  { id: 'humanas', name: 'Ciências Humanas', color: 'var(--teal-bar, #14b8a6)', subjects: ['história', 'historia', 'geografia', 'filosofia e sociologia'] },
  { id: 'red', name: 'Redação', color: '#86efac', subjects: ['redação', 'redacao'] },
]
const STAGES = [
  { name: 'Base', hint: 'fechar os livros do 3º ano', share: 0.35 },
  { name: 'Aprofundamento', hint: 'exercícios e questões', share: 0.3 },
  { name: 'Revisão', hint: 'resumos e erros', share: 0.2 },
  { name: 'Reta final', hint: 'simulados e redação', share: 0.15 },
]
const hoursOf = (sec) => Math.floor(sec / 3600)
const pad = (n) => String(n).padStart(2, '0')

function monthRange(a, b) {
  const m = (d) => shortDate(d).split(' ')[1]
  return m(a) === m(b) ? m(a) : `${m(a)} a ${m(b)}`
}

export default function Enem() {
  const profile = useProfile()
  const { subjects } = useSubjects()
  const [now, setNow] = useState(() => new Date())
  const [bySubject, setBySubject] = useState({})
  const [overview, setOverview] = useState(null)
  const [mocks, setMocks] = useState([])
  const [dateModal, setDateModal] = useState(false)
  const [mocksModal, setMocksModal] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.rpc('subject_totals').then(({ data }) => setBySubject(Object.fromEntries((data ?? []).map((r) => [r.subject_id, Number(r.seconds)]))))
    supabase.rpc('study_overview', { tz: timeZone() }).then(({ data }) => setOverview(data?.[0] ?? null))
    supabase
      .from('enem_mocks')
      .select('id, title, mock_date, score')
      .order('mock_date')
      .then(({ data }) => setMocks(data ?? []))
  }, [])

  const examDate = profile.enem_date ? parseDate(profile.enem_date) : null
  const diff = examDate ? Math.max(0, examDate - now) : 0
  const count = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    min: Math.floor((diff % 3600000) / 60000),
    sec: Math.floor((diff % 60000) / 1000),
  }
  const passed = examDate && examDate <= now
  const goalHours = profile.preferences?.enem_goal_hours ?? 600
  const totalSec = overview?.total_seconds ?? 0
  const totalHours = hoursOf(totalSec)

  // ---------- etapas ----------
  const chaptersDone = subjects.reduce((n, s) => n + s.current_chapter, 0)
  const chaptersTotal = subjects.reduce((n, s) => n + s.total_chapters, 0)
  const stages = useMemo(() => {
    if (!examDate) return []
    const todayStart = parseDate(isoDate(now))
    let start = profile.preferences?.enem_plan_start ? parseDate(profile.preferences.enem_plan_start) : todayStart
    if (start >= examDate) start = todayStart
    const span = examDate - start
    let acc = 0
    const list = STAGES.map((s) => {
      const a = new Date(+start + span * acc)
      acc += s.share
      const b = new Date(+start + span * Math.min(acc, 1))
      return { ...s, a, b }
    })
    const cur = list.findIndex((s) => todayStart < s.b)
    return list.map((s, i) => {
      const state = cur === -1 || i < cur ? 'done' : i === cur ? 'now' : 'next'
      let progress = state === 'done' ? 1 : 0
      if (state === 'now') progress = i === 0 ? (chaptersTotal ? chaptersDone / chaptersTotal : 0) : Math.max(0, Math.min(1, (todayStart - s.a) / (s.b - s.a)))
      return { ...s, state, progress }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examDate?.getTime(), profile.preferences?.enem_plan_start, chaptersDone, chaptersTotal, isoDate(now)])

  // ---------- horas por área ----------
  const areaHours = AREAS.map((a) => {
    const sec = subjects.filter((s) => a.subjects.includes(s.name.trim().toLowerCase())).reduce((n, s) => n + (bySubject[s.id] ?? 0), 0)
    return { ...a, sec }
  })
  const maxArea = Math.max(...areaHours.map((a) => a.sec), 1)

  // ---------- simulado ----------
  const today = isoDate(now)
  const nextMock = mocks.find((m) => m.mock_date >= today)
  const mockLabel = nextMock ? `${parseDate(nextMock.mock_date).getDate()} de ${MONTHS_LONG[parseDate(nextMock.mock_date).getMonth()]}` : ''

  const avg = overview?.days_studied ? overview.total_seconds / overview.days_studied : 0

  const boxes = [
    ['DIAS', String(count.days), true],
    ['HORAS', pad(count.hours)],
    ['MIN', pad(count.min)],
    ['SEG', pad(count.sec)],
  ]

  return (
    <>
      <div className="k-enem-head">
        <div className="k-page-head">
          <h1 className="k-title">
            <span className="k-enem-long">Contagem do Enem</span>
            <span className="k-enem-short">Enem</span>
          </h1>
          <p>Rumo à prova · a data é editável</p>
        </div>
        <button type="button" className="k-enem-edit" onClick={() => setDateModal(true)}>
          <Icon name="calendar" size={15} />
          Editar data da prova
        </button>
      </div>

      <GlassCard className="k-count">
        <div className="k-count__info">
          {examDate && (
            <span className="k-chip k-chip--green">
              <Icon name="flag" size={14} />
              Enem {examDate.getFullYear()}
            </span>
          )}
          <h2>Rumo ao Enem</h2>
          <p>
            {totalSec > 0 ? `Você já estudou ${totalHours >= 1 ? `${totalHours}h` : `${Math.floor(totalSec / 60)}min`} desde que começou. Cada bloco de estudo aproxima você da prova.` : 'Você ainda não registrou estudo. Cada bloco de estudo aproxima você da prova.'}
          </p>
          {!examDate && (
            <Button onClick={() => setDateModal(true)}>
              <Icon name="calendar" size={16} />
              Definir data do Enem
            </Button>
          )}
          {passed && <p className="k-count__note">A data já passou. Atualize para a próxima prova.</p>}
        </div>
        <div className="k-count__boxes" role="timer" aria-label="Tempo até o Enem">
          {boxes.map(([label, v, first]) => (
            <div key={label} className={first ? 'is-first' : ''}>
              <strong>{examDate ? v : '--'}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </GlassCard>

      <div className="k-enem-grid">
        <GlassCard className="k-plan">
          <div className="k-plan__head">
            <h2>Etapas do plano</h2>
            <span>4 etapas</span>
          </div>
          {!examDate && <p className="k-empty">Defina a data da prova para ver as etapas do plano.</p>}
          {stages.map((s, i) => (
            <div key={s.name} className={`k-stage is-${s.state}`}>
              <span className="k-stage__dot">
                <i>{i + 1}</i>
              </span>
              <div className="k-stage__txt">
                <strong>{s.name}</strong>
                <small>
                  {monthRange(s.a, s.b)} · {s.hint}
                </small>
              </div>
              {s.state === 'now' && (
                <div className="k-stage__prog">
                  <b>{Math.round(s.progress * 100)}%</b>
                  <ProgressBar value={s.progress} height={6} />
                </div>
              )}
              {s.state === 'next' && <span className="k-stage__pill">A seguir</span>}
              {s.state === 'done' && <span className="k-stage__pill is-done">Concluída</span>}
            </div>
          ))}
          <div className="k-mock">
            <div>
              <span className="k-label">PRÓXIMO SIMULADO</span>
              <strong>{nextMock ? `${mockLabel} · ${nextMock.title}` : 'Nenhum simulado agendado'}</strong>
              <small>{nextMock ? 'Prepare lápis, cronômetro e 5h30 livres.' : 'Agende um simulado para treinar com tempo de prova.'}</small>
            </div>
            <button type="button" className="k-mock__btn" onClick={() => setMocksModal(true)}>
              {nextMock ? 'Simulados' : 'Agendar'}
            </button>
          </div>
        </GlassCard>

        <GlassCard className="k-areas">
          <h2>Horas por área do Enem</h2>
          <div className="k-areas__rows">
            {areaHours.map((a) => (
              <div key={a.id} className="k-area">
                <div>
                  <span>{a.name}</span>
                  <b>{hoursOf(a.sec)}h</b>
                </div>
                <ProgressBar value={a.sec / maxArea} color={a.color} height={8} />
              </div>
            ))}
          </div>
          <div className="k-goalall">
            <span>Meta até a prova</span>
            <p>
              <strong>{totalHours}h</strong> <small>/ {goalHours}h</small>
            </p>
          </div>
          <ProgressBar value={goalHours ? totalHours / goalHours : 0} height={10} />
          <div className="k-areas__stats">
            <div>
              <span className="k-label">DIAS</span>
              <strong>{overview?.days_studied ?? 0}</strong>
            </div>
            <div>
              <span className="k-label">MÉDIA</span>
              <strong>{formatShort(avg)}</strong>
            </div>
            <div>
              <span className="k-label">MELHOR</span>
              <strong>{formatShort(overview?.best_day_seconds ?? 0)}</strong>
            </div>
          </div>
        </GlassCard>
      </div>

      {dateModal && <DateModal onClose={() => setDateModal(false)} date={profile.enem_date} goalHours={goalHours} />}
      {mocksModal && <MocksModal onClose={() => setMocksModal(false)} mocks={mocks} setMocks={setMocks} refresh={profile.refresh} />}
    </>
  )
}

function DateModal({ onClose, date, goalHours }) {
  const { updateProfile, updatePreferences, preferences } = useProfile()
  const [d, setD] = useState(date ?? '')
  const [g, setG] = useState(String(goalHours))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(e) {
    e.preventDefault()
    const hours = Number(g)
    if (!(hours > 0 && hours <= 5000)) return setError('A meta de horas vai de 1 a 5000.')
    setBusy(true)
    const { error: err } = await updateProfile({ enem_date: d || null })
    if (err) {
      setBusy(false)
      return setError('Não consegui salvar. Tente de novo.')
    }
    const today = isoDate(new Date())
    const keepStart = preferences.enem_plan_start && (!d || preferences.enem_plan_start < d)
    await updatePreferences({ enem_goal_hours: Math.round(hours), enem_plan_start: keepStart ? preferences.enem_plan_start : today })
    setBusy(false)
    onClose()
  }

  return (
    <Modal title="Data da prova" onClose={onClose} footer={<Button type="submit" form="enem-form" disabled={busy}>Salvar</Button>}>
      <form id="enem-form" onSubmit={save} className="k-modal__body" style={{ padding: 0, overflow: 'visible' }} noValidate>
        <label className="k-form-field">
          <span>Dia do Enem</span>
          <input type="date" value={d} onChange={(e) => setD(e.target.value)} />
        </label>
        <label className="k-form-field">
          <span>Meta de horas até a prova</span>
          <input type="number" inputMode="numeric" min="1" max="5000" value={g} onChange={(e) => setG(e.target.value)} />
        </label>
        <p className="k-form-hint">As etapas do plano (Base, Aprofundamento, Revisão e Reta final) são divididas entre hoje e a data da prova.</p>
        {error && (
          <p className="k-form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

function MocksModal({ onClose, mocks, setMocks, refresh }) {
  const [title, setTitle] = useState('Simulado Enem')
  const [day, setDay] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function add(e) {
    e.preventDefault()
    if (!title.trim()) return setError('Dê um nome para o simulado.')
    if (!day) return setError('Escolha a data.')
    setBusy(true)
    setError('')
    const { data, error: err } = await supabase.from('enem_mocks').insert({ id: crypto.randomUUID(), title: title.trim().slice(0, 60), mock_date: day }).select('id, title, mock_date, score').single()
    setBusy(false)
    if (err) return setError('Não consegui agendar. Tente de novo.')
    setMocks((l) => [...l, data].sort((a, b) => a.mock_date.localeCompare(b.mock_date)))
    setDay('')
  }

  async function saveScore(m, raw) {
    const score = raw === '' ? null : Math.max(0, Math.min(1000, Number(raw)))
    if (score === m.score) return
    const { error: err } = await supabase.from('enem_mocks').update({ score }).eq('id', m.id)
    if (err) return toast('Não consegui salvar a nota. Tente de novo.')
    setMocks((l) => l.map((x) => (x.id === m.id ? { ...x, score } : x)))
    if (score !== null && score >= 1000 && (await syncAchievements()).length) refresh()
  }

  async function remove(m) {
    const { error: err } = await supabase.from('enem_mocks').delete().eq('id', m.id)
    if (err) return toast('Não consegui excluir. Tente de novo.')
    setMocks((l) => l.filter((x) => x.id !== m.id))
  }

  return (
    <Modal title="Simulados" onClose={onClose}>
      <form onSubmit={add} className="k-mockform" noValidate>
        <label className="k-form-field">
          <span>Nome</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} />
        </label>
        <label className="k-form-field">
          <span>Data</span>
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <Button type="submit" disabled={busy}>
          Agendar
        </Button>
      </form>
      {error && (
        <p className="k-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="k-mocklist">
        {[...mocks].reverse().map((m) => (
          <div key={m.id} className="k-mockrow">
            <div>
              <strong>{m.title}</strong>
              <small>{shortDate(parseDate(m.mock_date))} {parseDate(m.mock_date).getFullYear()}</small>
            </div>
            <label>
              <span>Nota</span>
              <input type="number" inputMode="numeric" min="0" max="1000" defaultValue={m.score ?? ''} onBlur={(e) => saveScore(m, e.target.value)} placeholder="0–1000" />
            </label>
            <button type="button" onClick={() => remove(m)} aria-label={`Excluir ${m.title}`}>
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
        {mocks.length === 0 && <p className="k-empty">Nenhum simulado ainda.</p>}
      </div>
    </Modal>
  )
}
