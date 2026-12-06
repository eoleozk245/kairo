import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Chip, GlassCard } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import { useProfile } from '../context/ProfileContext.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import useMediaQuery, { DESKTOP_QUERY } from '../hooks/useMediaQuery.js'
import { syncAchievements } from '../lib/rewards.js'
import { supabase } from '../lib/supabase.js'
import { toast } from '../lib/toast.js'
import { shortDate } from '../lib/week.js'
import './notes.css'

const COLUMNS = 'id, subject_id, title, content, tags, exercises, example_title, example_body, doubt, created_at, updated_at'
const blank = (subjectId) => ({
  id: crypto.randomUUID(),
  subject_id: subjectId ?? null,
  title: '',
  content: '',
  tags: [],
  exercises: [],
  example_title: '',
  example_body: '',
  doubt: '',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
})
const isBlank = (n) => !n.title.trim() && !n.content.trim() && !n.example_title.trim() && !n.example_body.trim() && !n.doubt.trim() && n.exercises.length === 0 && n.tags.length === 0

const sameDay = (a, b) => a.toDateString() === b.toDateString()
function dayLabel(iso) {
  const d = new Date(iso)
  const now = new Date()
  if (sameDay(d, now)) return 'Hoje'
  if (sameDay(d, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'Ontem'
  return d.getFullYear() === now.getFullYear() ? shortDate(d) : `${shortDate(d)} ${d.getFullYear()}`
}
const fullLabel = (iso) => `${dayLabel(iso)}, ${new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
const preview = (n) => (n.content.split('\n').find((l) => l.trim()) || n.doubt || n.example_body || '').trim()

export default function Notes() {
  const { id } = useParams()
  const navigate = useNavigate()
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const { subjects } = useSubjects()
  const { refresh } = useProfile()
  const [notes, setNotes] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    supabase
      ?.from('notes')
      .select(COLUMNS)
      .order('updated_at', { ascending: false })
      .limit(500)
      .then(({ data }) => {
        setNotes(data ?? [])
        setLoaded(true)
      })
  }, [])

  const subjectName = (sid) => subjects.find((s) => s.id === sid)?.name ?? 'Sem matéria'

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return notes.filter((n) => {
      if (filter !== 'all' && n.subject_id !== filter) return false
      if (!term) return true
      return [n.title, n.content, n.doubt, n.example_title, n.example_body, n.tags.join(' '), subjectName(n.subject_id)].some((t) => t.toLowerCase().includes(term))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes, q, filter, subjects])

  const chipSubjects = useMemo(() => {
    const ids = new Set(notes.map((n) => n.subject_id))
    return subjects.filter((s) => ids.has(s.id))
  }, [notes, subjects])

  const selected = draft && draft.id === id ? draft : notes.find((n) => n.id === id)
  const current = id ? selected : desktop ? filtered[0] : null

  function newNote() {
    const d = blank(filter !== 'all' ? filter : subjects[0]?.id)
    setDraft(d)
    navigate(`/anotacoes/${d.id}`)
  }

  // muda na tela na hora; a gravação no banco vem depois (com atraso)
  const local = useCallback((n) => {
    const next = { ...n, updated_at: new Date().toISOString() }
    setDraft((d) => (d && d.id === n.id ? next : d))
    setNotes((l) => (l.some((x) => x.id === n.id) ? l.map((x) => (x.id === n.id ? next : x)) : l))
  }, [])

  const persist = useCallback(
    async (n) => {
      const row = { subject_id: n.subject_id, title: n.title, content: n.content, tags: n.tags, exercises: n.exercises, example_title: n.example_title, example_body: n.example_body, doubt: n.doubt }
      const isNew = !notes.some((x) => x.id === n.id)
      if (isNew) {
        if (isBlank(n)) return true
        const { data, error } = await supabase.from('notes').insert({ id: n.id, ...row }).select(COLUMNS).single()
        if (error && error.code !== '23505') return false
        if (!error) {
          setNotes((l) => (l.some((x) => x.id === n.id) ? l : [data ?? { ...n }, ...l]))
          setDraft((d) => (d && d.id === n.id ? null : d))
          syncAchievements().then((f) => f.length && refresh())
          return true
        }
        // 23505: já foi criada por uma gravação anterior; segue para atualizar
      }
      const { error } = await supabase.from('notes').update(row).eq('id', n.id)
      return !error
    },
    [notes, refresh],
  )

  async function remove(n) {
    if (notes.some((x) => x.id === n.id)) {
      const { error } = await supabase.from('notes').delete().eq('id', n.id)
      if (error) return toast('Não consegui excluir. Tente de novo.')
      setNotes((l) => l.filter((x) => x.id !== n.id))
    }
    setDraft(null)
    navigate('/anotacoes', { replace: true })
  }

  const list = (
    <div className="k-notes__list k-glass">
      <label className="k-notes__search">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar anotações" aria-label="Buscar anotações" />
      </label>
      <div className="k-notes__chips">
        <button type="button" className={filter === 'all' ? 'is-on' : ''} onClick={() => setFilter('all')}>
          Todas
        </button>
        {chipSubjects.map((s) => (
          <button key={s.id} type="button" className={filter === s.id ? 'is-on' : ''} onClick={() => setFilter(s.id)}>
            {s.name}
          </button>
        ))}
      </div>
      <div className="k-notes__cards">
        {filtered.map((n) => (
          <button key={n.id} type="button" className={`k-ncard ${current?.id === n.id ? 'is-on' : ''}`} onClick={() => navigate(`/anotacoes/${n.id}`)}>
            <strong>{n.title.trim() || 'Sem título'}</strong>
            <span className="k-ncard__sum">{preview(n) || 'Sem texto'}</span>
            <span className="k-ncard__meta">
              <em>{subjectName(n.subject_id)}</em>
              <time>{dayLabel(n.updated_at)}</time>
            </span>
          </button>
        ))}
        {loaded && filtered.length === 0 && <p className="k-empty">{notes.length === 0 ? 'Nenhuma anotação ainda. Toque em “Nova anotação”.' : 'Nada encontrado.'}</p>}
      </div>
    </div>
  )

  const editor = current ? (
    <NoteEditor key={current.id} note={current} subjects={subjects} isDraft={draft?.id === current.id} onLocal={local} onPersist={persist} onDelete={remove} onBack={() => navigate('/anotacoes')} desktop={desktop} />
  ) : (
    desktop && (
      <GlassCard className="k-notes__empty">
        <p>Selecione uma anotação ou crie uma nova.</p>
      </GlassCard>
    )
  )

  return (
    <>
      {(desktop || !id) && (
        <div className="k-notes-head">
          <div className="k-page-head">
            <h1 className="k-title">Anotações</h1>
            <p>Resumos e dúvidas por matéria</p>
          </div>
          {desktop && (
            <Button onClick={newNote}>
              <Icon name="plus" size={18} />
              Nova anotação
            </Button>
          )}
        </div>
      )}

      {desktop ? (
        <div className="k-notes">
          {list}
          {editor}
        </div>
      ) : id ? (
        editor || <p className="k-empty">Anotação não encontrada.</p>
      ) : (
        <>
          {list}
          <button type="button" className="k-fab" onClick={newNote} aria-label="Nova anotação">
            <Icon name="plus" size={26} />
          </button>
        </>
      )}
    </>
  )
}

function NoteEditor({ note, subjects, isDraft, onLocal, onPersist, onDelete, onBack, desktop }) {
  const [form, setForm] = useState(note)
  const [status, setStatus] = useState(isDraft ? '' : 'Salvo')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [tag, setTag] = useState('')
  const [newEx, setNewEx] = useState('')
  const dirty = useRef(false)
  const timer = useRef(null)
  const latest = useRef(form)
  const persistRef = useRef(onPersist)
  persistRef.current = onPersist
  latest.current = form

  // uma gravação por vez, na ordem (evita criar a mesma anotação duas vezes)
  const chain = useRef(Promise.resolve())
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    chain.current = chain.current.then(async () => {
      if (!dirty.current) return
      dirty.current = false
      setStatus('Salvando…')
      const ok = await persistRef.current(latest.current)
      if (!ok) dirty.current = true
      setStatus(ok ? 'Salvo' : 'Sem conexão: vou tentar de novo')
      if (!ok) timer.current = setTimeout(flush, 4000)
    })
    return chain.current
  }, [])

  // grava o que sobrou ao sair da anotação
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (dirty.current) persistRef.current(latest.current)
    },
    [],
  )

  function change(patch) {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setForm(next)
    onLocal(next)
    dirty.current = true
    setStatus('Editando…')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 800)
  }

  const showExample = useRef(!!(note.example_title || note.example_body))
  const showDoubt = useRef(!!note.doubt)
  const [, force] = useState(0)

  function addTag(e) {
    e.preventDefault()
    const t = tag.trim().replace(/^#/, '').toLowerCase().slice(0, 24)
    if (t && !form.tags.includes(t) && form.tags.length < 12) change({ tags: [...form.tags, t] })
    setTag('')
  }
  function addExercise(e) {
    e.preventDefault()
    const t = newEx.trim()
    if (t) change({ exercises: [...form.exercises, { id: crypto.randomUUID(), text: t.slice(0, 200), done: false }] })
    setNewEx('')
  }
  const setEx = (id, patch) => change({ exercises: form.exercises.map((x) => (x.id === id ? { ...x, ...patch } : x)) })

  return (
    <GlassCard className="k-editor" pad={0}>
      <div className="k-editor__top">
        {!desktop && (
          <button type="button" className="k-editor__back" onClick={async () => (await flush(), onBack())} aria-label="Voltar para a lista">
            <Icon name="back" size={20} />
          </button>
        )}
        <label className="k-editor__subject">
          <Icon name="book" size={14} />
          <select value={form.subject_id ?? ''} onChange={(e) => change({ subject_id: e.target.value || null })} aria-label="Matéria">
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
            <option value="">Sem matéria</option>
          </select>
        </label>
        <span className="k-editor__date">{isDraft && !form.title && !form.content ? 'Agora' : fullLabel(form.updated_at)}</span>
        <span className="k-editor__status" aria-live="polite">{status}</span>
        <button type="button" className={`k-editor__trash ${confirmDelete ? 'is-sure' : ''}`} onClick={() => (confirmDelete ? onDelete(form) : setConfirmDelete(true))} onBlur={() => setConfirmDelete(false)} aria-label={confirmDelete ? 'Confirmar exclusão' : 'Excluir anotação'}>
          <Icon name="trash" size={16} />
          {confirmDelete && <span>Confirmar</span>}
        </button>
      </div>

      <div className="k-editor__body">
        <input className="k-editor__title" value={form.title} onChange={(e) => change({ title: e.target.value })} placeholder="Título da anotação" maxLength={120} aria-label="Título" autoFocus={isDraft} />
        <AutoArea className="k-editor__text" value={form.content} onChange={(v) => change({ content: v })} placeholder="Escreva seu resumo aqui…" aria-label="Texto" />

        {showExample.current && (
          <section className="k-box k-box--example">
            <input value={form.example_title} onChange={(e) => change({ example_title: e.target.value })} placeholder="Título do exemplo" maxLength={80} aria-label="Título do exemplo" />
            <AutoArea value={form.example_body} onChange={(v) => change({ example_body: v })} placeholder="Escreva o exemplo…" aria-label="Exemplo" />
          </section>
        )}
        {showDoubt.current && (
          <section className="k-box k-box--doubt">
            <span className="k-label">DÚVIDA</span>
            <AutoArea value={form.doubt} onChange={(v) => change({ doubt: v })} placeholder="O que ficou sem entender?" aria-label="Dúvida" />
          </section>
        )}

        <section className="k-ex">
          <span className="k-label">EXERCÍCIOS PARA RESOLVER</span>
          {form.exercises.map((x) => (
            <div key={x.id} className={`k-ex__row ${x.done ? 'is-done' : ''}`}>
              <button type="button" className="k-ex__check" role="checkbox" aria-checked={x.done} aria-label="Concluído" onClick={() => setEx(x.id, { done: !x.done })}>
                {x.done && <Icon name="check" size={14} />}
              </button>
              <input value={x.text} onChange={(e) => setEx(x.id, { text: e.target.value })} maxLength={200} aria-label="Exercício" />
              <button type="button" className="k-ex__del" onClick={() => change({ exercises: form.exercises.filter((y) => y.id !== x.id) })} aria-label="Remover exercício">
                <Icon name="close" size={14} />
              </button>
            </div>
          ))}
          <form className="k-ex__add" onSubmit={addExercise}>
            <Icon name="plus" size={16} />
            <input value={newEx} onChange={(e) => setNewEx(e.target.value)} placeholder="Adicionar exercício" maxLength={200} aria-label="Novo exercício" />
          </form>
        </section>

        <div className="k-editor__extras">
          {!showExample.current && (
            <button type="button" onClick={() => ((showExample.current = true), force((n) => n + 1))}>
              <Icon name="plus" size={14} /> Exemplo
            </button>
          )}
          {!showDoubt.current && (
            <button type="button" onClick={() => ((showDoubt.current = true), force((n) => n + 1))}>
              <Icon name="plus" size={14} /> Dúvida
            </button>
          )}
        </div>

        <div className="k-tags">
          {form.tags.map((t) => (
            <Chip key={t} className="k-tag">
              #{t}
              <button type="button" onClick={() => change({ tags: form.tags.filter((x) => x !== t) })} aria-label={`Remover tag ${t}`}>
                <Icon name="close" size={12} />
              </button>
            </Chip>
          ))}
          <form onSubmit={addTag}>
            <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="# tag" maxLength={24} aria-label="Nova tag" />
          </form>
        </div>
      </div>
    </GlassCard>
  )
}

function AutoArea({ value, onChange, className, ...rest }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return <textarea ref={ref} rows={1} className={className} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
}
