import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, GlassCard, ProgressBar, ProgressRing } from '../components/ui/index.jsx'
import CountUp from '../components/ui/CountUp.jsx'
import Icon from '../components/ui/Icon.jsx'
import Modal from '../components/ui/Modal.jsx'
import { useProfile } from '../context/ProfileContext.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import useStudyDays, { sumDays } from '../hooks/useStudyDays.js'
import { awardXp, syncAchievements } from '../lib/rewards.js'
import { supabase } from '../lib/supabase.js'
import { toast } from '../lib/toast.js'
import { WEEKDAYS_LETTER, addDays, daysOfMonth, endOfMonth, formatMinutes, isoDate, mondayOf, parseDate, shortDate, weekdayIndex } from '../lib/week.js'
import './goals.css'

const GOAL_XP = 50
const COLUMNS = 'id, subject_id, title, type, target, progress, due_date, completed'
const TYPES = [
  ['weekly', 'Horas na semana'],
  ['monthly', 'Horas no mês'],
  ['chapters', 'Capítulos'],
  ['custom', 'Personalizada (eu marco o progresso)'],
]
const AUTO = new Set(['weekly', 'monthly', 'chapters'])
const hoursText = (min) => formatMinutes(Math.round(min))

export default function Goals() {
  const profile = useProfile()
  const { subjects } = useSubjects()
  const { days, loaded } = useStudyDays(62)
  const [goals, setGoals] = useState([])
  const [goalsLoaded, setGoalsLoaded] = useState(false)
  const [editing, setEditing] = useState(null) // null | 'new' | meta
  const [general, setGeneral] = useState(false)
  const autoDone = useRef(new Set())

  useEffect(() => {
    supabase?.from('goals').select(COLUMNS).order('created_at').then(({ data }) => {
      setGoals(data ?? [])
      setGoalsLoaded(true)
    })
  }, [])

  const now = new Date()
  const todayKey = isoDate(now)
  const todayIdx = weekdayIndex(now)
  const monday = mondayOf(now)
  const weekKeys = Array.from({ length: 7 }, (_, i) => isoDate(addDays(monday, i)))
  const monthKeys = daysOfMonth(now)

  const dailyGoal = profile.daily_goal_minutes ?? 120
  const weeklyGoal = profile.weekly_goal_minutes ?? 1200
  const monthlyGoal = profile.preferences?.monthly_goal_minutes ?? weeklyGoal * 4

  const todaySec = days[todayKey]?.total ?? 0
  const weekMin = Math.floor(sumDays(days, weekKeys) / 60)
  const monthMin = Math.floor(sumDays(days, monthKeys) / 60)
  const chaptersDone = subjects.reduce((n, s) => n + s.current_chapter, 0)
  const chaptersTotal = subjects.reduce((n, s) => n + s.total_chapters, 0)

  // progresso de cada meta: { value, target, label }
  function progressOf(g) {
    if (g.type === 'weekly' || g.type === 'monthly') {
      const ref = g.due_date ? parseDate(g.due_date) : now
      const keys = g.type === 'weekly' ? Array.from({ length: 7 }, (_, i) => isoDate(addDays(mondayOf(ref), i))) : daysOfMonth(ref)
      const value = Math.floor(sumDays(days, keys, g.subject_id) / 60)
      return { value, target: Number(g.target), label: `${hoursText(value)} / ${hoursText(Number(g.target))}` }
    }
    if (g.type === 'chapters') {
      const value = g.subject_id ? (subjects.find((s) => s.id === g.subject_id)?.current_chapter ?? 0) : chaptersDone
      return { value, target: Number(g.target), label: `${value} / ${Number(g.target)}` }
    }
    return { value: Number(g.progress), target: Number(g.target), label: `${Number(g.progress)} / ${Number(g.target)}` }
  }
  const ratioOf = (g) => {
    if (g.completed) return 1
    const p = progressOf(g)
    return p.target > 0 ? Math.min(1, p.value / p.target) : 0
  }

  async function setCompleted(g, completed) {
    const patch = completed ? { completed: true, progress: Number(g.target) } : { completed: false }
    const { error } = await supabase.from('goals').update(patch).eq('id', g.id)
    if (error) return toast('Não consegui salvar a meta. Tente de novo.')
    setGoals((l) => l.map((x) => (x.id === g.id ? { ...x, ...patch } : x)))
    if (completed) {
      if (await awardXp('Meta concluída', GOAL_XP, `goal:${g.id}`)) toast(`Meta concluída! +${GOAL_XP} XP`, 'xp')
      await syncAchievements()
      profile.refresh()
    }
  }

  // metas de horas e capítulos fecham sozinhas quando chegam no alvo
  useEffect(() => {
    if (!loaded || !goalsLoaded) return
    for (const g of goals) {
      if (g.completed || !AUTO.has(g.type) || autoDone.current.has(g.id)) continue
      const p = progressOf(g)
      if (p.target > 0 && p.value >= p.target) {
        autoDone.current.add(g.id)
        setCompleted(g, true)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, goalsLoaded, goals, days, subjects])

  const sorted = useMemo(
    () => [...goals].sort((a, b) => Number(a.completed) - Number(b.completed) || (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')),
    [goals],
  )
  const active = goals.filter((g) => !g.completed).length

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(now, i - 6)
    return { letter: WEEKDAYS_LETTER[weekdayIndex(d)], studied: (days[isoDate(d)]?.total ?? 0) > 0 }
  })
  const dailyRatio = dailyGoal > 0 ? todaySec / 60 / dailyGoal : 0

  function dueLabel(g) {
    if (g.completed) return 'concluída'
    if (!g.due_date) return ''
    const overdue = g.due_date < todayKey
    return `${overdue ? 'venceu em' : 'até'} ${shortDate(parseDate(g.due_date))}`
  }

  return (
    <>
      <div className="k-goals-head">
        <div className="k-page-head">
          <h1 className="k-title">Metas</h1>
          <p>Semana, mês e rumo ao Enem</p>
        </div>
        <Button onClick={() => setEditing('new')} aria-label="Nova meta">
          <Icon name="plus" size={18} />
          <span className="k-goals-head__label">Nova meta</span>
        </Button>
      </div>

      <div className="k-goals-stats">
        <GlassCard className="k-gstat">
          <span className="k-label">HORAS NA SEMANA</span>
          <p>
            <strong>
              <CountUp value={weekMin} format={hoursText} />
            </strong>
            <span> de {hoursText(weeklyGoal)}</span>
          </p>
          <Progress label="Progresso" value={weekMin / weeklyGoal} />
        </GlassCard>
        <GlassCard className="k-gstat">
          <span className="k-label">HORAS NO MÊS</span>
          <p>
            <strong>
              <CountUp value={monthMin} format={hoursText} />
            </strong>
            <span> de {hoursText(monthlyGoal)}</span>
          </p>
          <Progress label="Progresso" value={monthMin / monthlyGoal} color="var(--lime)" />
        </GlassCard>
        <GlassCard className="k-gstat k-gstat--chapters">
          <span className="k-label">CAPÍTULOS LIDOS</span>
          <p>
            <strong>
              <CountUp value={chaptersDone} />
            </strong>
            <span> de {chaptersTotal}</span>
          </p>
          <Progress label="Progresso" value={chaptersTotal ? chaptersDone / chaptersTotal : 0} color="var(--mint)" />
        </GlassCard>
      </div>

      <div className="k-goals-main">
      <GlassCard className="k-glist">
        <div className="k-glist__head">
          <h2>Metas ativas</h2>
          <span className="k-glist__count">{active} {active === 1 ? 'meta' : 'metas'}</span>
        </div>
        <div className="k-glist__rows">
          {sorted.map((g) => {
            const r = ratioOf(g)
            const p = progressOf(g)
            const subj = subjects.find((s) => s.id === g.subject_id)
            return (
              <div key={g.id} className={`k-goal-row ${g.completed ? 'is-done' : ''}`}>
                <button type="button" className="k-goal-row__check" aria-label={g.completed ? 'Reabrir meta' : 'Marcar como concluída'} aria-pressed={g.completed} onClick={() => setCompleted(g, !g.completed)}>
                  {g.completed && <Icon name="check" size={16} />}
                </button>
                <button type="button" className="k-goal-row__main" onClick={() => setEditing(g)}>
                  <strong>{g.title}</strong>
                  <small>{[dueLabel(g), !g.completed && p.target ? p.label : ''].filter(Boolean).join(' · ') || (subj?.name ?? '')}</small>
                </button>
                <b className="k-goal-row__pct">{Math.round(r * 100)}%</b>
                <ProgressBar className="k-goal-row__bar" value={r} height={6} color={g.completed ? 'rgba(232,245,238,0.55)' : undefined} />
              </div>
            )
          })}
          {goalsLoaded && sorted.length === 0 && <p className="k-empty">Você ainda não criou metas. Toque em “Nova meta”.</p>}
        </div>
      </GlassCard>

      <GlassCard className="k-gdaily">
        <div className="k-gdaily__head">
          <h2>
            Meta diária<span className="k-gdaily__mob"> · {hoursText(dailyGoal).toUpperCase()}</span>
          </h2>
          <button type="button" className="k-chip k-gdaily__chip" onClick={() => setGeneral(true)} aria-label="Ajustar metas gerais">
            {hoursText(dailyGoal)} por dia
            <Icon name="edit" size={13} />
          </button>
        </div>
        <ProgressRing value={dailyRatio} size="var(--gd-ring)" box={200} stroke={14} className="k-gdaily__ring">
          <span className="k-gdaily__pct">{Math.round(dailyRatio * 100)}%</span>
          <span className="k-gdaily__time">
            <strong>
              <CountUp value={Math.floor(todaySec / 60)} format={hoursText} />
            </strong>
            <small>de {hoursText(dailyGoal)} hoje</small>
          </span>
        </ProgressRing>
        <div className="k-gdaily__streak">
          <span className="k-gdaily__flame">
            <Icon name="flame" size={16} />
            Sequência de {profile.streak} {profile.streak === 1 ? 'dia' : 'dias'}
          </span>
          <div className="k-gdaily__days">
            {last7.map((d, i) => (
              <span key={i} className={d.studied ? 'is-on' : ''}>
                <i>{d.studied && <Icon name="check" size={14} />}</i>
                <small>{d.letter}</small>
              </span>
            ))}
          </div>
        </div>
      </GlassCard>
      </div>

      {editing && <GoalModal goal={editing === 'new' ? null : editing} subjects={subjects} onClose={() => setEditing(null)} onSaved={(row) => setGoals((l) => (l.some((x) => x.id === row.id) ? l.map((x) => (x.id === row.id ? row : x)) : [...l, row]))} onDeleted={(id) => setGoals((l) => l.filter((x) => x.id !== id))} />}
      {general && <GeneralModal onClose={() => setGeneral(false)} daily={dailyGoal} weekly={weeklyGoal} monthly={monthlyGoal} />}
    </>
  )
}

function Progress({ label, value, color }) {
  return (
    <div className="k-gstat__bar">
      <div>
        <span>{label}</span>
        <b style={color ? { color } : undefined}>{Math.round(Math.min(1, value || 0) * 100)}%</b>
      </div>
      <ProgressBar value={value || 0} height={8} color={color} />
    </div>
  )
}

const hoursToMin = (h) => Math.round(Number(String(h).replace(',', '.')) * 60)

function GoalModal({ goal, subjects, onClose, onSaved, onDeleted }) {
  const [type, setType] = useState(goal?.type ?? 'weekly')
  const [subjectId, setSubjectId] = useState(goal?.subject_id ?? '')
  const timeType = type === 'weekly' || type === 'monthly'
  const [target, setTarget] = useState(goal ? String(timeType ? Number(goal.target) / 60 : Number(goal.target)) : '10')
  const [progress, setProgress] = useState(String(goal?.progress ?? 0))
  const [due, setDue] = useState(goal?.due_date ?? '')
  const [title, setTitle] = useState(goal?.title ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  function changeType(t) {
    setType(t)
    if (goal) return
    const now = new Date()
    if (t === 'weekly') setDue(isoDate(addDays(mondayOf(now), 6)))
    else if (t === 'monthly') setDue(isoDate(endOfMonth(now)))
    else setDue('')
    setTarget(t === 'weekly' ? '10' : t === 'monthly' ? '40' : t === 'chapters' ? '10' : '3')
  }

  const unit = timeType ? 'Meta em horas' : type === 'chapters' ? (subjectId ? 'Chegar ao capítulo' : 'Capítulos a concluir') : 'Quantidade'
  const subj = subjects.find((s) => s.id === subjectId)

  function autoTitle(t) {
    const x = Number(String(t).replace(',', '.'))
    if (type === 'weekly') return `Estudar ${x}h ${subj ? `de ${subj.name} ` : ''}nesta semana`
    if (type === 'monthly') return `Estudar ${x}h ${subj ? `de ${subj.name} ` : ''}no mês`
    if (type === 'chapters') return subj ? `Chegar ao capítulo ${x} de ${subj.name}` : `Concluir ${x} capítulos`
    return ''
  }

  async function save(e) {
    e.preventDefault()
    const raw = Number(String(target).replace(',', '.'))
    if (!(raw > 0)) return setError('A meta precisa ser maior que zero.')
    if (type === 'custom' && !title.trim()) return setError('Dê um nome para a meta.')
    const tgt = timeType ? hoursToMin(target) : Math.round(raw)
    const prog = type === 'custom' ? Math.max(0, Number(progress) || 0) : (goal?.progress ?? 0)
    const row = {
      subject_id: type === 'custom' ? null : subjectId || null,
      title: (title.trim() || autoTitle(target)).slice(0, 90),
      type,
      target: tgt,
      progress: prog,
      due_date: due || null,
    }
    setBusy(true)
    setError('')
    const q = goal ? supabase.from('goals').update(row).eq('id', goal.id) : supabase.from('goals').insert({ id: crypto.randomUUID(), completed: false, ...row })
    const { data, error: err } = await q.select(COLUMNS).single()
    setBusy(false)
    if (err) return setError('Não consegui salvar. Confira a internet e tente de novo.')
    onSaved(data)
    onClose()
  }

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true)
    setBusy(true)
    const { error: err } = await supabase.from('goals').delete().eq('id', goal.id)
    setBusy(false)
    if (err) return setError('Não consegui excluir. Tente de novo.')
    onDeleted(goal.id)
    onClose()
  }

  return (
    <Modal
      title={goal ? 'Editar meta' : 'Nova meta'}
      onClose={onClose}
      footer={
        <>
          {goal && (
            <Button type="button" variant="ghost" className="k-btn--danger" onClick={remove} disabled={busy} aria-label="Excluir meta">
              <Icon name="trash" size={18} />
              {confirmDelete && 'Confirmar'}
            </Button>
          )}
          <Button type="submit" form="goal-form" disabled={busy}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={save} className="k-modal__body" style={{ padding: 0, overflow: 'visible' }} noValidate>
        <label className="k-form-field">
          <span>Tipo</span>
          <select value={type} onChange={(e) => changeType(e.target.value)} disabled={!!goal}>
            {TYPES.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {type !== 'custom' && (
          <label className="k-form-field">
            <span>Matéria</span>
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Todas as matérias</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="k-form-row">
          <label className="k-form-field">
            <span>{unit}</span>
            <input type="number" inputMode="decimal" min="0" step={timeType ? '0.5' : '1'} value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          {type === 'custom' ? (
            <label className="k-form-field">
              <span>Progresso atual</span>
              <input type="number" inputMode="numeric" min="0" value={progress} onChange={(e) => setProgress(e.target.value)} />
            </label>
          ) : (
            <label className="k-form-field">
              <span>Prazo (opcional)</span>
              <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </label>
          )}
        </div>
        {type === 'custom' && (
          <label className="k-form-field">
            <span>Prazo (opcional)</span>
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
        )}
        <label className="k-form-field">
          <span>{type === 'custom' ? 'Nome da meta' : 'Nome (opcional)'}</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder={type === 'custom' ? 'Ex.: Resolver 3 simulados do Enem' : autoTitle(target)} autoComplete="off" />
        </label>
        <p className="k-form-hint">{type === 'custom' ? 'Você mesmo atualiza o progresso.' : 'O progresso vem sozinho do seu estudo, e a meta fecha quando chega no alvo (+50 XP).'}</p>
        {confirmDelete && <p className="k-form-error">Toque em “Confirmar” para excluir esta meta.</p>}
        {error && (
          <p className="k-form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

function GeneralModal({ onClose, daily, weekly, monthly }) {
  const { updateProfile, updatePreferences } = useProfile()
  const [d, setD] = useState(String(daily / 60))
  const [w, setW] = useState(String(weekly / 60))
  const [m, setM] = useState(String(monthly / 60))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(e) {
    e.preventDefault()
    const dm = hoursToMin(d)
    const wm = hoursToMin(w)
    const mm = hoursToMin(m)
    if (![dm, wm, mm].every((x) => x > 0)) return setError('Use valores maiores que zero.')
    if (dm > 24 * 60) return setError('A meta diária não pode passar de 24h.')
    setBusy(true)
    const { error: err } = await updateProfile({ daily_goal_minutes: dm, weekly_goal_minutes: wm })
    if (err) {
      setBusy(false)
      return setError('Não consegui salvar. Tente de novo.')
    }
    await updatePreferences({ monthly_goal_minutes: mm })
    setBusy(false)
    onClose()
  }

  return (
    <Modal title="Metas gerais" onClose={onClose} footer={<Button type="submit" form="general-form" disabled={busy}>Salvar</Button>}>
      <form id="general-form" onSubmit={save} className="k-modal__body" style={{ padding: 0, overflow: 'visible' }} noValidate>
        {[
          ['Meta por dia (horas)', d, setD],
          ['Meta por semana (horas)', w, setW],
          ['Meta por mês (horas)', m, setM],
        ].map(([label, v, set]) => (
          <label key={label} className="k-form-field">
            <span>{label}</span>
            <input type="number" inputMode="decimal" min="0" step="0.5" value={v} onChange={(e) => set(e.target.value)} />
          </label>
        ))}
        {error && (
          <p className="k-form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
