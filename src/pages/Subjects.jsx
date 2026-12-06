import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, ProgressBar } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import Modal from '../components/ui/Modal.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import { useProfile } from '../context/ProfileContext.jsx'
import { useTimer } from '../context/TimerContext.jsx'
import { awardXp, syncAchievements } from '../lib/rewards.js'
import { toast } from '../lib/toast.js'
import { supabase } from '../lib/supabase.js'
import { formatHours } from '../lib/week.js'
import './subjects.css'

const CHAPTER_XP = 30
const PALETTE = ['#34d399', '#bef264', '#2dd4bf', '#a7f3d0', '#86efac', '#99f6e4', '#d9f99d', '#6ee7b7', '#5eead4']
const pct = (s) => (s.total_chapters > 0 ? Math.min(100, Math.round((s.current_chapter / s.total_chapters) * 100)) : 0)

export default function Subjects() {
  const { subjects, loaded } = useSubjects()
  const timer = useTimer()
  const navigate = useNavigate()
  const [totals, setTotals] = useState({}) // matéria -> segundos de todos os tempos
  const [editing, setEditing] = useState(null) // null | 'new' | matéria

  useEffect(() => {
    let alive = true
    supabase?.rpc('subject_totals').then(({ data }) => {
      if (alive && data) setTotals(Object.fromEntries(data.map((r) => [r.subject_id, Number(r.seconds)])))
    })
    return () => {
      alive = false
    }
  }, [])

  // total gravado + o que já passou na sessão de hoje (vem do cronômetro)
  const seconds = (id) => (totals[id] ?? 0) + (timer.today[id] ?? 0)

  function study(id) {
    timer.setSubject(id)
    navigate('/cronometro')
  }

  return (
    <>
      <div className="k-subjects-head">
        <div className="k-page-head">
          <h1 className="k-title">Matérias</h1>
          <p>
            <span className="k-sub-long">Livros do 3º ano e conteúdo completo do Enem</span>
            <span className="k-sub-short">Livros do 3º ano e Enem</span>
          </p>
        </div>
        <Button onClick={() => setEditing('new')} aria-label="Nova matéria">
          <Icon name="plus" size={18} />
          <span className="k-subjects-head__label">Nova matéria</span>
        </Button>
      </div>

      {loaded && subjects.length === 0 && <p className="k-empty">Nenhuma matéria ainda. Toque em “Nova matéria” para começar.</p>}

      <div className="k-subj-grid">
        {subjects.map((s) => (
          <article key={s.id} className="k-subj k-glass" style={{ '--c': s.color }}>
            <div className="k-subj__icon">
              <Icon name="book" size={20} />
            </div>
            <div className="k-subj__title">
              <h3>
                <button type="button" className="k-subj__open" onClick={() => setEditing(s)} aria-label={`Editar ${s.name}`}>
                  {s.name}
                </button>
              </h3>
              <p>
                Livro do 3º ano · {s.total_chapters} {s.total_chapters === 1 ? 'capítulo' : 'capítulos'}
              </p>
            </div>
            <span className="k-subj__pct">{pct(s)}%</span>
            <p className="k-subj__chap">
              Capítulo {s.current_chapter} de {s.total_chapters}
            </p>
            <p className="k-subj__meta">
              Capítulo {s.current_chapter} de {s.total_chapters} · {formatHours(seconds(s.id))} estudadas
            </p>
            <ProgressBar className="k-subj__bar" value={pct(s) / 100} color={s.color} height={8} />
            <span className="k-subj__hours">{formatHours(seconds(s.id))} estudadas</span>
            <button type="button" className="k-subj__study" onClick={() => study(s.id)}>
              <Icon name="play" size={14} />
              Estudar
            </button>
          </article>
        ))}
      </div>

      {editing && (
        <SubjectModal
          subject={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onStudy={(id) => {
            setEditing(null)
            study(id)
          }}
        />
      )}
    </>
  )
}

function SubjectModal({ subject, onClose, onStudy }) {
  const { addSubject, updateSubject, removeSubject } = useSubjects()
  const { refresh } = useProfile()
  const [name, setName] = useState(subject?.name ?? '')
  const [color, setColor] = useState(subject?.color ?? PALETTE[0])
  const [total, setTotal] = useState(String(subject?.total_chapters ?? 10))
  const [current, setCurrent] = useState(String(subject?.current_chapter ?? 0))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function save(e) {
    e.preventDefault()
    const n = name.trim()
    const t = Number(total)
    const c = subject ? Number(current) : 0
    if (!n) return setError('Dê um nome para a matéria.')
    if (n.length > 40) return setError('O nome pode ter até 40 letras.')
    if (!Number.isInteger(t) || t < 0 || t > 200) return setError('O total de capítulos vai de 0 a 200.')
    if (!Number.isInteger(c) || c < 0 || c > t) return setError('O capítulo atual não pode passar do total.')
    setBusy(true)
    setError('')
    const { error: err } = subject ? await updateSubject(subject.id, { name: n, color, total_chapters: t, current_chapter: c }) : await addSubject({ name: n, color, total_chapters: t })
    if (err) {
      setBusy(false)
      return setError('Não consegui salvar. Confira a internet e tente de novo.')
    }
    // cada capítulo novo vale 30 XP (uma vez só, mesmo se o número voltar e subir de novo)
    if (subject && c > subject.current_chapter) {
      let gained = 0
      for (let n = subject.current_chapter + 1; n <= c; n++) if (await awardXp('Capítulo concluído', CHAPTER_XP, `chapter:${subject.id}:${n}`)) gained += CHAPTER_XP
      if (gained) toast(`Capítulo concluído! +${gained} XP`, 'xp')
      await syncAchievements()
      refresh()
    }
    setBusy(false)
    onClose()
  }

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true)
    setBusy(true)
    const { error: err } = await removeSubject(subject.id)
    setBusy(false)
    if (err) return setError('Não consegui excluir. Tente de novo.')
    onClose()
  }

  return (
    <Modal
      title={subject ? 'Editar matéria' : 'Nova matéria'}
      onClose={onClose}
      footer={
        <>
          {subject && (
            <Button type="button" variant="ghost" className="k-btn--danger" onClick={remove} disabled={busy} aria-label="Excluir matéria">
              <Icon name="trash" size={18} />
              {confirmDelete && 'Confirmar'}
            </Button>
          )}
          <Button type="submit" form="subject-form" disabled={busy}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="subject-form" onSubmit={save} className="k-modal__body" style={{ padding: 0, overflow: 'visible' }} noValidate>
        <label className="k-form-field">
          <span>Nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ex.: Inglês" autoComplete="off" />
        </label>
        <div className="k-form-field">
          <span>Cor</span>
          <div className="k-swatches">
            {PALETTE.map((c) => (
              <button key={c} type="button" style={{ background: c }} aria-pressed={color === c} aria-label={`Cor ${c}`} onClick={() => setColor(c)} />
            ))}
          </div>
        </div>
        <div className="k-form-row">
          <label className="k-form-field">
            <span>Total de capítulos</span>
            <input type="number" inputMode="numeric" min="0" max="200" value={total} onChange={(e) => setTotal(e.target.value)} />
          </label>
          {subject && (
            <label className="k-form-field">
              <span>Capítulo atual</span>
              <input type="number" inputMode="numeric" min="0" max={total} value={current} onChange={(e) => setCurrent(e.target.value)} />
            </label>
          )}
        </div>
        {subject && (
          <Button type="button" variant="ghost" onClick={() => onStudy(subject.id)}>
            <Icon name="play" size={14} />
            Estudar agora
          </Button>
        )}
        {confirmDelete && <p className="k-form-error">Excluir apaga a matéria, mas o tempo estudado continua no histórico. Toque em “Confirmar” para excluir.</p>}
        {error && (
          <p className="k-form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
