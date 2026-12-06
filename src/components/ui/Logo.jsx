import './ui.css'

// Selo verde com a letra K. O K é separado para a animação de abertura
// poder mostrar o selo vazio primeiro (kVisible=false).
export default function Logo({ size = 40, glow = false, kVisible = true, className = '', style, ...rest }) {
  return (
    <span
      className={`k-logo ${glow ? 'k-logo--glow' : ''} ${className}`}
      style={{
        '--size': typeof size === 'number' ? `${size}px` : size,
        '--k-opacity': kVisible ? 1 : 0,
        '--k-scale': kVisible ? 1 : 0.7,
        ...style,
      }}
      aria-label="Kairo"
      {...rest}
    >
      <svg className="k-logo__k" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 4v16M7 12.5 17 4M10.5 11 18 20" />
      </svg>
    </span>
  )
}
