import Logo from '../ui/Logo.jsx'

// Logo + nome. É usado no menu lateral, no cabeçalho do celular e também
// na animação de abertura (overlay), onde o selo, o K e o nome entram em tempos diferentes.
export default function Brand({ variant = 'desktop', overlay = false, logoVisible = true, kVisible = true, nameVisible = true }) {
  // data-brand marca o lugar de verdade, para a animação medir onde encaixar
  const marker = overlay ? {} : { 'data-brand': '' }
  const style = { '--name-opacity': nameVisible ? 1 : 0 }
  const logo = (
    <span data-logo-slot style={{ display: 'inline-flex', visibility: logoVisible ? 'visible' : 'hidden' }}>
      <Logo size={variant === 'desktop' ? 40 : 36} kVisible={kVisible} />
    </span>
  )

  if (variant === 'desktop') {
    return (
      <div className="k-brand" style={style} {...marker}>
        {logo}
        <div className="k-brand__text">
          <strong>Kairo</strong>
          <span>estude no seu tempo</span>
        </div>
      </div>
    )
  }
  return (
    <div className="k-mheader__brand" style={style} {...marker}>
      {logo}
      <strong>Kairo</strong>
    </div>
  )
}
