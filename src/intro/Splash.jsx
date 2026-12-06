import Logo from '../components/ui/Logo.jsx'
import './intro.css'

// Selo vazio no centro + barra de carregamento. Usado pela animação de abertura
// e também pela tela de espera enquanto o login é verificado (assim não há "pulo").
export function LoadingGroup({ sealRef, progress = 0.35, fast = false, infoVisible = true, sealHidden = false, showK = false, breathe = true }) {
  return (
    <div className="k-intro__group">
      <div ref={sealRef} className={`k-intro__seal ${breathe ? 'k-intro__seal--breathe' : ''}`} style={{ visibility: sealHidden ? 'hidden' : 'visible' }}>
        <Logo size="var(--seal)" glow kVisible={showK} />
      </div>
      <div className="k-intro__info" style={{ opacity: infoVisible ? 1 : 0 }}>
        <div className="k-intro__bar" role="progressbar" aria-label="Carregando">
          <i style={{ '--p': progress, transitionDuration: fast ? '0.3s' : '1.4s' }} />
        </div>
        <span>preparando seu espaço de estudo</span>
      </div>
    </div>
  )
}

export default function Splash() {
  return (
    <div className="k-intro__stage">
      <LoadingGroup />
    </div>
  )
}
