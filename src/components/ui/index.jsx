import './ui.css'
import { useRef } from 'react'
import Logo from './Logo.jsx'
import { useReveal } from '../../intro/reveal.js'

export { Logo }

const cx = (...c) => c.filter(Boolean).join(' ')

export function GlassCard({ as: Tag = 'div', tint = false, pad, className, style, children, ...rest }) {
  return (
    <Tag className={cx('k-glass', tint && 'k-glass--tint', className)} style={{ ...(pad != null && { '--pad': `${pad}px` }), ...style }} {...rest}>
      {children}
    </Tag>
  )
}

// value: de 0 a 1
export function ProgressBar({ value = 0, color, height = 8, className, ...rest }) {
  const ref = useRef(null)
  const shown = useReveal(ref) // durante a abertura, a barra só enche quando a onda passa
  const v = shown ? Math.max(0, Math.min(1, value)) : 0
  return (
    <div ref={ref} className={cx('k-bar', className)} style={{ '--h': `${height}px` }} role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} {...rest}>
      <div className="k-bar__fill" style={{ '--value': v, ...(color && { '--color': color }) }} />
    </div>
  )
}

// size: número (px) ou texto CSS (ex.: "min(340px, 80vw)"). box: tamanho do desenho, quando size é texto.
export function ProgressRing({ value = 0, size = 120, box, stroke = 10, color, children, className }) {
  const v = Math.max(0, Math.min(1, value))
  const b = typeof size === 'number' ? size : (box ?? 120)
  const r = (b - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className={cx('k-ring', className)} style={{ '--size': typeof size === 'number' ? `${size}px` : size, ...(color && { '--color': color }) }}>
      <svg viewBox={`0 0 ${b} ${b}`} aria-hidden="true">
        <circle className="k-ring__track" cx={b / 2} cy={b / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle className="k-ring__arc" cx={b / 2} cy={b / 2} r={r} fill="none" strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - v)} />
      </svg>
      <div className="k-ring__content">{children}</div>
    </div>
  )
}

export function Chip({ green = false, className, children, ...rest }) {
  return (
    <span className={cx('k-chip', green && 'k-chip--green', className)} {...rest}>
      {children}
    </span>
  )
}

export function Button({ variant = 'primary', block = false, className, children, ...rest }) {
  return (
    <button className={cx('k-btn', variant === 'ghost' && 'k-btn--ghost', block && 'k-btn--block', className)} {...rest}>
      {children}
    </button>
  )
}

export function Toggle({ checked, onChange, label }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="k-toggle" onClick={() => onChange?.(!checked)} />
}
