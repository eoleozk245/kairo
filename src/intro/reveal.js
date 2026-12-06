import { useEffect, useState } from 'react'

// A animação de abertura avisa aqui por onde a onda verde já passou.
// Assim os números e barras do site começam a contar só quando a onda chega neles.
let wave = { active: false, cx: 0, cy: 0, r: -1 }
const subs = new Set()
const emit = () => subs.forEach((f) => f())

export const beginIntro = () => {
  wave = { active: true, cx: 0, cy: 0, r: -1 }
}
export const setWaveRadius = (cx, cy, r) => {
  wave = { active: true, cx, cy, r }
  emit()
}
export const endIntro = () => {
  if (!wave.active) return
  wave = { ...wave, active: false }
  emit()
}

// true quando a onda já passou pelo elemento (ou quando não há animação em andamento)
export function useReveal(ref) {
  const [revealed, setRevealed] = useState(() => !wave.active)
  useEffect(() => {
    if (revealed) return
    const check = () => {
      if (!wave.active) return setRevealed(true)
      const el = ref.current
      if (!el) return
      const b = el.getBoundingClientRect()
      const d = Math.hypot(b.left + b.width / 2 - wave.cx, b.top + b.height / 2 - wave.cy)
      if (d <= wave.r) setRevealed(true)
    }
    subs.add(check)
    check()
    const safety = setTimeout(() => setRevealed(true), 9000) // nunca deixa os números zerados
    return () => {
      subs.delete(check)
      clearTimeout(safety)
    }
  }, [revealed, ref])
  return revealed
}

// Executa assim que a abertura terminar (ou já, se ela não estiver rodando)
export function whenIntroDone(fn) {
  if (!wave.active) return fn()
  const once = () => {
    if (wave.active) return
    subs.delete(once)
    fn()
  }
  subs.add(once)
}
