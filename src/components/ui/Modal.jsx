import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon.jsx'
import './modal.css'

// Janela: no celular sobe de baixo (folha), no computador abre no centro.
export default function Modal({ title, onClose, children, footer }) {
  const box = useRef(null)

  useEffect(() => {
    const prev = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const scrollY = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    box.current?.querySelector('input, select, textarea, button:not(.k-modal__x)')?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = scrollY
      prev?.focus?.()
    }
  }, [onClose])

  return createPortal(
    <div className="k-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="k-modal__box" ref={box} role="dialog" aria-modal="true" aria-label={title}>
        <header className="k-modal__head">
          <h2>{title}</h2>
          <button type="button" className="k-modal__x" onClick={onClose} aria-label="Fechar">
            <Icon name="close" size={18} />
          </button>
        </header>
        <div className="k-modal__body">{children}</div>
        {footer && <footer className="k-modal__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
