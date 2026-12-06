import { Logo } from '../ui/index.jsx'
import Icon from '../ui/Icon.jsx'
import { useProfile, formatXp } from '../../context/ProfileContext.jsx'

export default function MobileHeader() {
  const p = useProfile()
  return (
    <header className="k-mheader">
      <div className="k-mheader__brand">
        <span data-logo-slot>
          <Logo size={36} />
        </span>
        <strong>Kairo</strong>
      </div>
      <div className="k-mheader__right">
        <span className="k-chip k-chip--green">
          <Icon name="trophy" size={14} />
          {formatXp(p.xp)} XP
        </span>
        <span className="k-avatar">{p.name[0]}</span>
      </div>
    </header>
  )
}
