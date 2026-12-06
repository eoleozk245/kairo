import { Link } from 'react-router-dom'
import { GlassCard } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import { MORE_ITEMS } from '../components/layout/nav.js'

// Só aparece no celular: guarda as telas que não cabem na barra de abas.
export default function More() {
  return (
    <>
      <div className="k-page-head">
        <h1 className="k-title">Mais</h1>
        <p>Outras telas do Kairo</p>
      </div>
      <div className="k-morelist">
        {MORE_ITEMS.map((i) => (
          <GlassCard as={Link} to={i.to} key={i.to} className="k-morelink" pad={0}>
            <span className="k-morelink__icon">
              <Icon name={i.icon} size={22} />
            </span>
            <span className="k-morelink__text">
              <strong>{i.label}</strong>
              <span>{i.hint}</span>
            </span>
            <Icon name="chevron" size={18} className="k-dim" />
          </GlassCard>
        ))}
      </div>
    </>
  )
}
