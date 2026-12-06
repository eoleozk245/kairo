import { useEffect, useState } from 'react'
import { GlassCard, ProgressBar, ProgressRing } from '../components/ui/index.jsx'
import CountUp from '../components/ui/CountUp.jsx'
import Icon from '../components/ui/Icon.jsx'
import { useProfile } from '../context/ProfileContext.jsx'
import { loadAchievements, statValue, syncAchievements } from '../lib/rewards.js'
import { supabase } from '../lib/supabase.js'
import { levelTitle } from '../lib/xp.js'
import { mondayOf } from '../lib/week.js'
import './achievements.css'

const fmt = (n) => n.toLocaleString('pt-BR')

export default function Achievements() {
  const p = useProfile()
  const [data, setData] = useState(null) // { defs, unlocked, stats }
  const [weekXp, setWeekXp] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const fresh = await syncAchievements() // confere se alguma conquista já pode abrir
      if (fresh.length) p.refresh()
      const d = await loadAchievements()
      if (alive) setData(d)
      const { data: ev } = await supabase.from('xp_events').select('points').gte('created_at', mondayOf(new Date()).toISOString())
      if (alive) setWeekXp((ev ?? []).reduce((n, r) => n + r.points, 0))
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const next = p.xpToNext
  const missing = Math.max(0, next - p.xp)
  const ratio = next > 0 ? Math.min(1, p.xp / next) : 0
  const total = data?.defs.length ?? 24
  const done = data?.unlocked.size ?? 0

  const stats = (cls) => (
        <div className={`k-level__stats ${cls}`}>
          <div>
            <span className="k-label">CONQUISTAS</span>
            <strong>
              {done} / {total}
            </strong>
          </div>
          <div>
            <span className="k-label">SEQUÊNCIA</span>
            <strong>
              <CountUp value={p.streak} format={(n) => `${n} ${n === 1 ? 'dia' : 'dias'}`} />
            </strong>
          </div>
          <div>
            <span className="k-label">XP NA SEMANA</span>
            <strong>
              <CountUp value={weekXp} format={(n) => `+${fmt(n)}`} />
            </strong>
          </div>
        </div>
  )

  return (
    <>
      <div className="k-ach-head">
        <div className="k-page-head">
          <h1 className="k-title">
            <span className="k-ach-long">Conquistas e XP</span>
            <span className="k-ach-short">Conquistas</span>
          </h1>
          <p>
            Faltam {fmt(missing)} XP para o nível {p.level + 1}
          </p>
        </div>
        <span className="k-chip k-chip--green k-ach-chip">
          <Icon name="trophy" size={14} />
          {fmt(p.xp)} XP
        </span>
      </div>

      <GlassCard className="k-level">
        <ProgressRing value={ratio} size="var(--lv-ring)" box={124} stroke={10} className="k-level__ring">
          <span className="k-level__lab">NÍVEL</span>
          <strong className="k-level__num">{p.level}</strong>
        </ProgressRing>
        <div className="k-level__info">
          <h2>{levelTitle(p.level)}</h2>
          <p className="k-level__next">
            Próximo: Nível {p.level + 1} · {levelTitle(p.level + 1)}
          </p>
          <ProgressBar className="k-level__bar" value={ratio} height={8} />
          <div className="k-level__xp">
            <span>
              {fmt(p.xp)} / {fmt(next)} XP
            </span>
            <b>{Math.round(ratio * 100)}%</b>
          </div>
        </div>
        {stats('k-level__stats--in')}
      </GlassCard>

      {stats('k-level__stats--out')}

      <div className="k-ach-sub">
        <h2>Medalhas</h2>
        <span>
          {done}/{total}
        </span>
      </div>

      <div className="k-ach-grid">
        {(data?.defs ?? []).map((a) => {
          const value = data.stats ? statValue(a.criteria_type, data.stats) : 0
          const open = data.unlocked.has(a.id)
          const partial = !open && value > 0
          return (
            <article key={a.id} className={`k-ach ${open ? 'is-open' : ''}`}>
              <div className="k-ach__icon">
                <Icon name={a.icon} size={22} />
              </div>
              <h3>{a.title}</h3>
              <p>{a.description}</p>
              {open && <span className="k-ach__tag is-open">Desbloqueada +{a.xp_reward} XP</span>}
              {partial && (
                <div className="k-ach__prog">
                  <ProgressBar value={value / a.criteria_target} height={6} />
                  <small>
                    {fmt(value)} / {fmt(a.criteria_target)}
                  </small>
                </div>
              )}
              {!open && !partial && <span className="k-ach__tag">Bloqueada</span>}
            </article>
          )
        })}
      </div>
    </>
  )
}
