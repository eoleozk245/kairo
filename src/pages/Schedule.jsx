import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, ProgressBar } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import Modal from '../components/ui/Modal.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import useMediaQuery, { DESKTOP_QUERY } from '../hooks/useMediaQuery.js'
import { supabase } from '../lib/supabase.js'
import { WEEKDAYS_LETTER, WEEKDAYS_LONG, WEEKDAYS_SHORT, addDays, formatMinutes, formatRange, hhmm, isoDate, minutesOf, mondayOf, weekdayIndex } from '../lib/week.js'
import './schedule.css'

const COLUMNS = 'id, subject_id, weekday, start_time, end_time, topic, status, done_on'
const sortBlocks = (l) => [...l].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time))

export default function Schedule() {
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const { subjects } = useSubjects()
  const today = new Date()
  const todayIdx = weekdayIndex(today)
  const thisMonday = mondayOf(today)

  const [monday, setMonday] = useState(thisMonday)
  const [day, setDay] = useState(todayIdx) // dia escolhido no celular
  const [blocks, setBlocks] = useState([])
  const [loadError, setLoadError] = useState(false)
  const [editing, setEditing] = useState(null) // null | { block?, weekday }

  useEffect(() => {
    let alive = true
    supabase
      ?.from('schedule_blocks')
      .select(COLUMNS)
      .then(({ data, error }) => {
        if (!alive) return
        if (error) return setLoadError(true)
        setBlocks(sortBlocks(data ?? []))
      })
    return () => {
      alive = false
    }
  }, [])

  const isCurrentWeek = isoDate(monday) === isoDate(thisMonday)
  const dateOf = (weekday) => addDays(monday, weekday)
  const isDone = (b) => b.done_on === isoDate(dateOf(b.weekday))
  const subjectOf = (b) => subjects.find((s) => s.id === b.subject_id)
  const duration = (b) => minutesOf(b.end_time) - minutesOf(b.start_time)

  const nowMin = today.getHours() * 60 + today.getMinutes()
  const inProgress = (b) => isCurrentWeek && b.weekday === todayIdx && !isDone(b) && nowMin >= minutesOf(b.start_time) && nowMin < minutesOf(b.end_time)

  const stats = useMemo(() => {
    const planned = blocks.reduce((n, b) => n + duration(b), 0)
    const done = blocks.filter((b) => b.done_on === isoDate(addDays(monday, b.weekday))).reduce((n, b) => n + duration(b), 0)
    return { planned, done, left: planned - done, pct: planned ? Math.round((done / planned) * 100) : 0 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, monday])

  const upsert = useCallback((row) => setBlocks((l) => sortBlocks([...l.filter((b) => b.id !== row.id), row])), [])
  const drop = useCallback((id) => setBlocks((l) => l.filter((b) => b.id !== id)), [])

  const weekNav = (
    <div className="k-week-nav">
      <button type="button" className="k-week-nav__arrow" onClick={() => setMonday((m) => addDays(m, -7))} aria-label="Semana anterior">
        <Icon name="back" size={18} />
      </button>
      <button type="button" className={`k-week-nav__now ${isCurrentWeek ? 'is-on' : ''}`} onClick={() => setMonday(thisMonday)}>
        Semana atual
      </button>
      <button type="button" className="k-week-nav__arrow k-week-nav__arrow--next" onClick={() => setMonday((m) => addDays(m, 7))} aria-label="Próxima semana">
        <Icon name="back" size={18} />
      </button>
    </div>
  )

  const summary = (
    <div className="k-glass k-sched-sum">
      <div className="k-sched-sum__nums">
        <div>
          <span className="k-label">PLANEJADO</span>
          <strong>{formatMinutes(stats.planned)}</strong>
        </div>
        <div>
          <span className="k-label">FEITO</span>
          <strong>{formatMinutes(stats.done)}</strong>
        </div>
        <div>
          <span className="k-label">RESTANTE</span>
          <strong>{formatMinutes(stats.left)}</strong>
        </div>
      </div>
      <div className="k-sched-sum__bar">
        <div>
          <span>Progresso da semana</span>
          <b>{stats.pct}%</b>
        </div>
        <ProgressBar value={stats.pct / 100} height={8} />
      </div>
    </div>
  )

  return (
    <>
      <div className="k-sched-head">
        <div className="k-page-head">
          <h1 className="k-title">{desktop ? 'Cronograma semanal' : 'Cronograma'}</h1>
          <p>{formatRange(monday)}</p>
        </div>
        <div className="k-sched-head__actions">
          {weekNav}
          <Button onClick={() => setEditing({ weekday: desktop ? todayIdx : day })} aria-label="Novo bloco">
            <Icon name="plus" size={18} />
            <span className="k-sched-head__label">Novo bloco</span>
          </Button>
        </div>
      </div>

      {loadError && <p className="k-form-error">Não consegui carregar o cronograma. Confira a internet e recarregue.</p>}

      {desktop ? (
        <div className="k-week">
          {WEEKDAYS_SHORT.map((name, w) => {
            const list = blocks.filter((b) => b.weekday === w)
            const isToday = isCurrentWeek && w === todayIdx
            return (
              <section key={w} className={`k-week__col ${isToday ? 'is-today' : ''}`} aria-label={WEEKDAYS_LONG[w]}>
                <header>
                  <span>{name}</span>
                  <strong>{String(dateOf(w).getDate()).padStart(2, '0')}</strong>
                </header>
                {list.map((b) => (
                  <BlockCard key={b.id} b={b} subject={subjectOf(b)} done={isDone(b)} onOpen={() => setEditing({ block: b, weekday: w })} />
                ))}
                <button type="button" className="k-week__add" onClick={() => setEditing({ weekday: w })} aria-label={`Adicionar bloco na ${WEEKDAYS_LONG[w].toLowerCase()}`}>
                  <Icon name="plus" size={18} />
                </button>
              </section>
            )
          })}
        </div>
      ) : (
        <>
          <div className="k-days" role="tablist" aria-label="Dia da semana">
            {WEEKDAYS_LETTER.map((l, w) => (
              <button key={w} type="button" role="tab" aria-selected={day === w} aria-label={`${WEEKDAYS_LONG[w]}, dia ${dateOf(w).getDate()}`} className={`k-days__d ${day === w ? 'is-on' : ''} ${isCurrentWeek && w === todayIdx ? 'is-today' : ''}`} onClick={() => setDay(w)}>
                <span>{l}</span>
                <strong>{String(dateOf(w).getDate()).padStart(2, '0')}</strong>
              </button>
            ))}
          </div>
          <div className="k-daylist">
            {blocks.filter((b) => b.weekday === day).map((b) => (
              <div key={b.id} className="k-daylist__row">
                <time>{hhmm(b.start_time)}</time>
                <BlockCard b={b} subject={subjectOf(b)} done={isDone(b)} live={inProgress(b)} onOpen={() => setEditing({ block: b, weekday: day })} row />
              </div>
            ))}
            {blocks.every((b) => b.weekday !== day) && <p className="k-empty">Nenhum bloco neste dia.</p>}
            <Button variant="ghost" block onClick={() => setEditing({ weekday: day })}>
              <Icon name="plus" size={18} />
              Adicionar bloco
            </Button>
          </div>
        </>
      )}

      {summary}

      {editing && <BlockModal {...editing} subjects={subjects} blocks={blocks} monday={monday} onClose={() => setEditing(null)} onSaved={upsert} onDeleted={drop} />}
    </>
  )
}

function BlockCard({ b, subject, done, live, row, onOpen }) {
  const title = subject?.name ?? (b.topic || 'Bloco')
  const sub = subject ? b.topic : ''
  return (
    <button type="button" className={`k-block ${row ? 'k-block--row' : ''} ${done ? 'is-done' : ''} ${live ? 'is-live' : ''}`} style={{ '--c': subject?.color ?? '#34d399' }} onClick={onOpen}>
      <span className="k-block__time">{hhmm(b.start_time)}</span>
      <span className="k-block__title">{title}</span>
      {sub && <span className="k-block__sub">{sub}</span>}
      {done && !row && (
        <span className="k-block__done">
          <Icon name="check" size={14} /> Feito
        </span>
      )}
      {row && (done || live) && <span className={`k-block__pill ${live ? 'is-live' : ''}`}>{done ? 'Concluído' : 'Em andamento'}</span>}
    </button>
  )
}

function BlockModal({ block, weekday, subjects, blocks, monday, onClose, onSaved, onDeleted }) {
  const lastEnd = blocks.filter((b) => b.weekday === weekday).reduce((m, b) => (b.end_time > m ? b.end_time : m), '07:00')
  const [subjectId, setSubjectId] = useState(block ? (block.subject_id ?? '') : (subjects[0]?.id ?? ''))
  const [wd, setWd] = useState(block?.weekday ?? weekday)
  const [start, setStart] = useState(block ? hhmm(block.start_time) : hhmm(lastEnd))
  const [end, setEnd] = useState(block ? hhmm(block.end_time) : addHour(hhmm(lastEnd)))
  const [topic, setTopic] = useState(block?.topic ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const doneDate = isoDate(addDays(monday, wd))
  const done = block?.done_on === doneDate

  async function write(patch) {
    if (block) return supabase.from('schedule_blocks').update(patch).eq('id', block.id).select(COLUMNS).single()
    return supabase.from('schedule_blocks').insert({ id: crypto.randomUUID(), ...patch }).select(COLUMNS).single()
  }

  async function save(e, extra = {}) {
    e?.preventDefault()
    if (!start || !end) return setError('Escolha o horário de início e de fim.')
    if (minutesOf(end) <= minutesOf(start)) return setError('O fim precisa ser depois do início.')
    if (!subjectId && !topic.trim()) return setError('Sem matéria, escreva um título (ex.: Revisão).')
    setBusy(true)
    setError('')
    const { data, error: err } = await write({ subject_id: subjectId || null, weekday: wd, start_time: start, end_time: end, topic: topic.trim().slice(0, 80), ...extra })
    setBusy(false)
    if (err) return setError('Não consegui salvar. Confira a internet e tente de novo.')
    onSaved(data)
    onClose()
  }

  const toggleDone = (e) => save(e, done ? { done_on: null, status: 'planned' } : { done_on: doneDate, status: 'done' })

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true)
    setBusy(true)
    const { error: err } = await supabase.from('schedule_blocks').delete().eq('id', block.id)
    setBusy(false)
    if (err) return setError('Não consegui excluir. Tente de novo.')
    onDeleted(block.id)
    onClose()
  }

  return (
    <Modal
      title={block ? 'Editar bloco' : 'Novo bloco'}
      onClose={onClose}
      footer={
        <>
          {block && (
            <Button type="button" variant="ghost" className="k-btn--danger" onClick={remove} disabled={busy} aria-label="Excluir bloco">
              <Icon name="trash" size={18} />
              {confirmDelete && 'Confirmar'}
            </Button>
          )}
          <Button type="submit" form="block-form" disabled={busy}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="block-form" onSubmit={save} className="k-modal__body" style={{ padding: 0, overflow: 'visible' }} noValidate>
        <label className="k-form-field">
          <span>Matéria</span>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
            <option value="">Outro (sem matéria)</option>
          </select>
        </label>
        <label className="k-form-field">
          <span>Dia da semana</span>
          <select value={wd} onChange={(e) => setWd(Number(e.target.value))}>
            {WEEKDAYS_LONG.map((n, i) => (
              <option key={i} value={i}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="k-form-row">
          <label className="k-form-field">
            <span>Início</span>
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="k-form-field">
            <span>Fim</span>
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <label className="k-form-field">
          <span>{subjectId ? 'Tópico (opcional)' : 'Título'}</span>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder={subjectId ? 'Ex.: Funções do 2º grau' : 'Ex.: Revisão, Simulado'} autoComplete="off" />
        </label>
        {block && (
          <Button type="button" variant="ghost" onClick={toggleDone} disabled={busy}>
            <Icon name="check" size={16} />
            {done ? 'Desfazer “feito” desta semana' : 'Marcar como feito nesta semana'}
          </Button>
        )}
        <p className="k-form-hint">O bloco se repete toda semana. “Feito” vale só para a semana que você está vendo.</p>
        {confirmDelete && <p className="k-form-error">Excluir remove o bloco de todas as semanas. Toque em “Confirmar” para excluir.</p>}
        {error && (
          <p className="k-form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

function addHour(t) {
  const m = Math.min(minutesOf(t) + 60, 23 * 60 + 59)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
