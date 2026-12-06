import { NavLink, useLocation } from 'react-router-dom'
import Icon from '../ui/Icon.jsx'
import { TAB_ITEMS, MORE_PATHS } from './nav.js'

export default function TabBar() {
  const { pathname } = useLocation()
  // "Mais" fica ativa em /mais e em todas as telas que moram dentro dela
  const moreActive = MORE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  return (
    <nav className="k-tabbar" aria-label="Principal">
      {TAB_ITEMS.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className="k-tab">
          <Icon name={i.icon} size={22} />
          <span>{i.label}</span>
        </NavLink>
      ))}
      <NavLink to="/mais" className={`k-tab ${moreActive ? 'active' : ''}`}>
        <Icon name="menu" size={22} />
        <span>Mais</span>
      </NavLink>
    </nav>
  )
}
