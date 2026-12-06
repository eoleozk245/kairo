import { useEffect, useRef, useState } from 'react'
import { useReveal } from '../../intro/reveal.js'

const easeOut = (t) => 1 - Math.pow(1 - t, 3)

// Número que sobe de 0 até o valor quando a onda da abertura passa (ou na hora, nas outras visitas).
export default function CountUp({ value, format = String, duration = 900 }) {
  const ref = useRef(null)
  const revealed = useReveal(ref)
  const [shown, setShown] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    if (!revealed) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || current.current === value) {
      current.current = value
      setShown(value)
      return
    }
    const from = current.current
    const t0 = performance.now()
    let raf
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / duration)
      current.current = from + (value - from) * easeOut(t)
      setShown(current.current)
      if (t < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [revealed, value, duration])

  return <span ref={ref}>{format(Math.round(shown))}</span>
}
