import { useSyncExternalStore } from 'react'
import { Chip, GlassCard, ProgressRing } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import { useSubjects } from '../context/SubjectsContext.jsx'
import { useProfile } from '../context/ProfileContext.jsx'
import { useTimer, useTimerView } from '../context/TimerContext.jsx'
import * as ambient from '../lib/ambient.js'
import { canChangeSubject, formatClock, formatStudy } from '../lib/timerEngine.js'
import './timer.css'

const useAmbient = () => useSyncExternalStore(ambient.subscribe, ambient.getState)

const PHASE_LABEL = { short: 'PAUSA CURTA', long: 'PAUSA LONGA' }

export default function Timer() {
  const t = useTimer()
  const v = useTimerView()
  const { subjects } = useSubjects()
  const { updatePreferences } = useProfile()
  const { timer, settings } = t

  const subject = subjects.find((s) => s.id === timer.subjectId)
  const running = timer.status === 'running'
  const idle = timer.status === 'idle'
  const focus = timer.mode === 'free' || timer.phase === 'focus'
  const canPickSubject = canChangeSubject(timer, v.now)

  // Tempo de hoje por matéria = o que já foi gravado + o trecho que está rodando agora
  const liveSeconds = (id) => (t.today[id] ?? 0) + (id === timer.subjectId && focus ? Math.floor(v.elapsed / 1000) : 0)

  const label = timer.mode === 'free' ? 'MODO LIVRE' : timer.phase === 'focus' ? `FOCO · CICLO ${timer.cycle} DE ${settings.cycles}` : PHASE_LABEL[timer.phase]
  const untilLong = settings.cycles - timer.cycle
  const hint =
    timer.mode === 'free'
      ? 'Sem limite de tempo. Toque em ✓ para salvar.'
      : timer.phase !== 'focus'
        ? 'Respire. O próximo foco começa logo em seguida.'
        : untilLong > 0
          ? `Pausa longa em ${untilLong} ${untilLong === 1 ? 'ciclo' : 'ciclos'}`
          : 'Pausa longa depois deste ciclo'

  function resetClick() {
    if (timer.mode === 'free') {
      // no modo livre o ↺ descarta; pede confirmação se já tinha tempo
      if (v.elapsed >= 60000 && !window.confirm('Descartar este tempo sem salvar?')) return
      t.reset(false)
    } else t.reset(true)
  }

  function mainClick() {
    if (running) t.pause()
    else t.start()
  }

  return (
    <>
      <div className="k-timer__head">
        <div className="k-page-head">
          <h1 className="k-title">Cronômetro</h1>
          <p>Escolha a matéria e foque.</p>
        </div>
        <div className="k-seg" role="tablist" aria-label="Modo">
          {[
            ['pomodoro', 'Pomodoro'],
            ['free', 'Livre'],
          ].map(([id, name]) => (
            <button key={id} role="tab" aria-selected={timer.mode === id} className={timer.mode === id ? 'is-on' : ''} disabled={!idle && timer.mode !== id} onClick={() => t.setMode(id)}>
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="k-timer__grid">
        {/* ---------- Relógio ---------- */}
        <GlassCard className="k-timer__main" pad={0}>
          <a className="k-timer__chip" href="#materias-lista" onClick={(e) => (e.preventDefault(), document.getElementById('materias-lista')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))}>
            <Chip green>
              <Icon name="book" size={14} />
              {subject ? subject.name : 'Escolha uma matéria'}
            </Chip>
          </a>

          <ProgressRing value={v.progress} size="var(--ring-size)" box={340} stroke={12} color={timer.phase === 'focus' || timer.mode === 'free' ? undefined : 'var(--mint)'} className="k-timer__ring">
            <div className="k-timer__time" aria-live="off">
              {formatClock(v.displayMs, v.free && v.displayMs >= 3600000)}
            </div>
            <div className="k-timer__label">{label}</div>
          </ProgressRing>

          <div className="k-timer__controls">
            <button className="k-ctl" onClick={resetClick} aria-label={timer.mode === 'free' ? 'Descartar' : 'Reiniciar fase'} title={timer.mode === 'free' ? 'Descartar' : 'Reiniciar fase'}>
              <Icon name="reset" size={20} />
            </button>
            <button className="k-ctl k-ctl--main" onClick={mainClick} disabled={!subject} aria-label={running ? 'Pausar' : timer.status === 'paused' ? 'Continuar' : 'Começar'}>
              <Icon name={running ? 'pause' : 'playfill'} size={28} />
            </button>
            {timer.mode === 'free' ? (
              <button className="k-ctl" onClick={() => t.reset(true)} disabled={idle} aria-label="Concluir e salvar" title="Concluir e salvar">
                <Icon name="check" size={20} />
              </button>
            ) : (
              <button className="k-ctl" onClick={t.skip} aria-label="Pular fase" title="Pular fase">
                <Icon name="skip" size={20} />
              </button>
            )}
          </div>

          <div className="k-timer__cycles">
            {timer.mode === 'pomodoro' && (
              <div className="k-dots" aria-hidden="true">
                {Array.from({ length: settings.cycles }, (_, i) => (
                  <i key={i} className={i < timer.cycle ? 'is-on' : ''} />
                ))}
              </div>
            )}
            <span>{hint}</span>
          </div>
          {t.saveError && (
            <p className="k-timer__warn" role="status">
              Sem conexão: guardei o estudo no aparelho e envio assim que voltar.
            </p>
          )}
        </GlassCard>

        {/* ---------- Lateral ---------- */}
        <div className="k-timer__side">
          <GlassCard className="k-subjects" id="materias-lista">
            <h2>Matéria</h2>
            <div className="k-subjects__list" role="listbox" aria-label="Matéria">
              {subjects.map((s) => (
                <button key={s.id} role="option" aria-selected={s.id === timer.subjectId} className={`k-subject ${s.id === timer.subjectId ? 'is-on' : ''}`} disabled={!canPickSubject && s.id !== timer.subjectId} onClick={() => t.setSubject(s.id)}>
                  <i style={{ background: s.color }} />
                  <span>{s.name}</span>
                  <em>{formatStudy(liveSeconds(s.id))}</em>
                </button>
              ))}
            </div>
            {!canPickSubject && <p className="k-timer__lock">A matéria fica fixa durante o foco. Pause ou conclua para trocar.</p>}
          </GlassCard>

          <Sounds />

          <GlassCard className="k-pomo">
            <h2>Pomodoro</h2>
            <div className="k-pomo__grid">
              {[
                ['focus', 'Foco', 1, 120],
                ['short', 'Pausa', 1, 60],
                ['long', 'Longa', 1, 90],
              ].map(([key, name, min, max]) => (
                <Stepper key={key} label={name} value={settings[key]} unit="min" min={min} max={max} disabled={!idle} onChange={(n) => updatePreferences({ pomodoro: { ...settings, [key]: n } })} />
              ))}
            </div>
            <div className="k-pomo__cycles">
              <span>Ciclos até a pausa longa</span>
              <Stepper inline value={settings.cycles} min={2} max={8} disabled={!idle} onChange={(n) => updatePreferences({ pomodoro: { ...settings, cycles: n } })} />
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  )
}

function Stepper({ label, value, unit, min, max, disabled, inline, onChange }) {
  const set = (n) => onChange(Math.min(max, Math.max(min, n)))
  return (
    <div className={`k-step ${inline ? 'k-step--inline' : ''}`}>
      {label && <span className="k-label">{unit ? `${label} (${unit})` : label}</span>}
      <div className="k-step__row">
        <button type="button" onClick={() => set(value - 1)} disabled={disabled || value <= min} aria-label={`Diminuir ${label ?? 'ciclos'}`}>
          <Icon name="minus" size={14} />
        </button>
        <strong>
          {value}
        </strong>
        <button type="button" onClick={() => set(value + 1)} disabled={disabled || value >= max} aria-label={`Aumentar ${label ?? 'ciclos'}`}>
          <Icon name="plus" size={14} />
        </button>
      </div>
    </div>
  )
}

function Sounds() {
  const a = useAmbient()
  const pct = Math.round(a.volume * 100)
  return (
    <GlassCard className="k-sounds">
      <h2>Sons ambiente</h2>
      <div className="k-sounds__grid">
        {ambient.SOUNDS.map((s) => (
          <button key={s.id} className={a.current === s.id ? 'is-on' : ''} aria-pressed={a.current === s.id} onClick={() => (a.current === s.id ? ambient.stop() : ambient.play(s.id))}>
            {s.label}
          </button>
        ))}
      </div>
      <label className="k-volume">
        <span>Volume</span>
        <input type="range" min="0" max="100" value={pct} style={{ '--v': pct }} onChange={(e) => ambient.setVolume(e.target.value / 100)} aria-label="Volume dos sons ambiente" />
        <b>{pct}%</b>
      </label>
    </GlassCard>
  )
}
