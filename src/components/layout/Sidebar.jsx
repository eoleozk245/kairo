import { NavLink } from 'react-router-dom'
import { Logo, ProgressBar } from '../ui/index.jsx'
import Icon from '../ui/Icon.jsx'
import { useProfile, formatXp } from '../../context/ProfileContext.jsx'
import { MAIN_ITEMS, SETTINGS_ITEM } from './nav.js'

function Item({ to, label, icon, end }) {
  return (
    <NavLink to={to} end={end} className="k-nav__item">
      <Icon name={icon} size={20} />
      <span>{label}</span>
    </NavLink>
  )
}

export default function Sidebar() {
  const p = useProfile()
  return (
    <aside className="k-sidebar">
      <div className="k-brand">
        {/* data-logo-slot: ponto de encaixe da animação de abertura */}
        <span data-logo-slot>
          <Logo size={40} />
        </span>
        <div className="k-brand__text">
          <strong>Kairo</strong>
          <span>estude no seu tempo</span>
        </div>
      </div>

      <nav className="k-nav" aria-label="Principal">
        {MAIN_ITEMS.map((i) => (
          <Item key={i.to} {...i} />
        ))}
      </nav>

      <div className="k-sidebar__bottom">
        <Item {...SETTINGS_ITEM} />
        <div className="k-usercard">
          <div className="k-usercard__row">
            <span className="k-avatar">{p.name[0]}</span>
            <div>
              <strong>{p.name}</strong>
              <span>
                Nível {p.level} · {p.streak} {p.streak === 1 ? 'dia seguido' : 'dias seguidos'}
              </span>
            </div>
          </div>
          <ProgressBar value={p.xp / p.xpToNext} height={6} />
          <span className="k-usercard__xp">
            {formatXp(p.xp)} / {formatXp(p.xpToNext)} XP
          </span>
        </div>
      </div>
    </aside>
  )
}
