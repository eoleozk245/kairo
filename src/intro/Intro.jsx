import { useEffect, useRef, useState } from 'react'
import Brand from '../components/layout/Brand.jsx'
import useMediaQuery, { DESKTOP_QUERY } from '../hooks/useMediaQuery.js'
import { LoadingGroup } from './Splash.jsx'
import { setWaveRadius } from './reveal.js'
import './intro.css'

// Linha do tempo (ms)
const MIN_LOADING = 1200 // o selo fica parado ao menos isso, mesmo se os dados chegarem logo
const TRAVEL_MS = 760
const WAVE_MS = 1500
const FEATHER = 70 // borda suave da revelação
const TRAIL = [34, 28, 22, 16, 10] // tamanho das bolinhas do rastro

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()))
const easeOut = (t) => 1 - Math.pow(1 - t, 1.7) // ritmo mais uniforme: dá para ver cada bloco surgir
const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })

function setMask(el, x, y, r) {
  const m = `radial-gradient(circle at ${x}px ${y}px, transparent ${r - FEATHER}px, #000 ${r}px)`
  el.style.webkitMaskImage = m
  el.style.maskImage = m
}

// 1) selo vazio parado no centro, com barra  2) viaja até a logo, sem girar e sem K
// 3) encaixa ("tuc" + anel de pulso)  4) o K e o nome aparecem  5) a onda revela o site
export default function Intro({ ready, onDone }) {
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)')

  const [phase, setPhase] = useState('loading') // loading | travel | land | wave
  const [progress, setProgress] = useState(0.35)
  const [fast, setFast] = useState(false)
  const [target, setTarget] = useState(null)
  const [kVisible, setK] = useState(false)
  const [nameVisible, setName] = useState(false)
  const [showBrand, setShowBrand] = useState(true)

  const mountedAt = useRef(performance.now())
  const stageRef = useRef(null)
  const sealRef = useRef(null)
  const coverRef = useRef(null)
  const brandRef = useRef(null)
  const pulseRef = useRef(null)
  const ringRef = useRef(null)
  const ring2Ref = useRef(null)
  const ghostRefs = useRef([])
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    const t = setTimeout(() => setProgress(0.62), 60)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    const anims = []
    const alive = () => !cancelled

    async function run() {
      await sleep(Math.max(0, MIN_LOADING - (performance.now() - mountedAt.current)))
      if (!alive()) return
      setFast(true)
      setProgress(1)
      await sleep(320)
      if (!alive()) return

      // Movimento reduzido: sem viagem nem onda, só um fade rápido
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const opts = { duration: 250, fill: 'forwards' }
        const a = coverRef.current.animate([{ opacity: 1 }, { opacity: 0 }], opts)
        anims.push(a, stageRef.current.animate([{ opacity: 1 }, { opacity: 0 }], opts))
        await a.finished
        if (alive()) onDoneRef.current()
        return
      }

      // Onde a logo vai ficar de verdade (menu lateral ou cabeçalho)
      const brandEl = document.querySelector('[data-brand]')
      const lr = brandEl.querySelector('[data-logo-slot]').getBoundingClientRect()
      const br = brandEl.getBoundingClientRect()
      const lc = center(lr)
      setTarget({ brand: br, logo: lr, cx: lc.x, cy: lc.y })
      await nextFrame()
      await nextFrame()
      if (!alive()) return

      // 2) Viagem: só translate + scale, nunca rotate
      const sr = sealRef.current.getBoundingClientRect()
      const sc = center(sr)
      const dx = lc.x - sc.x
      const dy = lc.y - sc.y
      const scale = lr.width / sr.width
      ghostRefs.current.forEach((el, i) => {
        const s = TRAIL[i]
        Object.assign(el.style, { left: `${sc.x - s / 2}px`, top: `${sc.y - s / 2}px`, width: `${s}px`, height: `${s}px` })
      })
      setPhase('travel')
      const easing = 'cubic-bezier(.65,0,.3,1)'
      const travel = sealRef.current.animate(
        [{ transform: 'translate(0px,0px) scale(1)' }, { transform: `translate(${dx}px,${dy}px) scale(${scale})` }],
        { duration: TRAVEL_MS, easing, fill: 'forwards' },
      )
      anims.push(travel)
      ghostRefs.current.forEach((el, i) => {
        anims.push(
          el.animate(
            [
              { transform: 'translate(0px,0px)', opacity: 0 },
              { opacity: 0.5 - i * 0.08, offset: 0.2 },
              { transform: `translate(${dx}px,${dy}px)`, opacity: 0 },
            ],
            { duration: TRAVEL_MS, delay: 55 * (i + 1), easing },
          ),
        )
      })
      await travel.finished
      if (!alive()) return

      // 3) Encaixa: "tuc" + anel de pulso
      setPhase('land')
      await nextFrame()
      brandRef.current
        ?.querySelector('.k-logo')
        ?.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(0.9)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' })
      pulseRef.current?.animate([{ transform: 'scale(1)', opacity: 0.9 }, { transform: 'scale(2.1)', opacity: 0 }], { duration: 650, easing: 'ease-out' })

      // 4) Só agora o K (fade + scale 0,7 → 1) e o nome
      await sleep(230)
      if (!alive()) return
      setK(true)
      setName(true)
      await sleep(520)
      if (!alive()) return

      // 5) A onda sai do selo até os cantos
      setPhase('wave')
      const W = window.innerWidth
      const H = window.innerHeight
      const R = Math.hypot(Math.max(lc.x, W - lc.x), Math.max(lc.y, H - lc.y)) + FEATHER + 10
      ;[ringRef.current, ring2Ref.current].forEach((el) => Object.assign(el.style, { left: `${lc.x}px`, top: `${lc.y}px`, width: `${2 * R}px`, height: `${2 * R}px` }))
      setMask(coverRef.current, lc.x, lc.y, 0)
      setTimeout(() => alive() && setShowBrand(false), 420) // a onda já passou pela logo

      await new Promise((resolve) => {
        const t0 = performance.now()
        const frame = (now) => {
          if (!alive()) return resolve()
          const t = Math.min(1, (now - t0) / WAVE_MS)
          const e = easeOut(t)
          setMask(coverRef.current, lc.x, lc.y, R * e)
          setWaveRadius(lc.x, lc.y, R * e - FEATHER / 2)
          ringRef.current.style.transform = `translate(-50%,-50%) scale(${Math.max(e, 0.001)})`
          ringRef.current.style.opacity = t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15
          const t2 = Math.max(0, Math.min(1, (now - t0 - 140) / WAVE_MS))
          const e2 = easeOut(t2)
          ring2Ref.current.style.transform = `translate(-50%,-50%) scale(${Math.max(e2, 0.001)})`
          ring2Ref.current.style.opacity = t2 === 0 ? 0 : (t2 < 0.85 ? 0.5 : 0.5 * (1 - (t2 - 0.85) / 0.15))
          if (t < 1 || t2 < 1) requestAnimationFrame(frame)
          else resolve()
        }
        requestAnimationFrame(frame)
      })
      if (alive()) onDoneRef.current()
    }

    run().catch(() => {}) // animação cancelada (ex.: a tela foi fechada)
    return () => {
      cancelled = true
      anims.forEach((a) => {
        try {
          a.cancel()
        } catch {
          /* já terminou */
        }
      })
    }
  }, [ready])

  const landed = phase === 'land' || phase === 'wave'
  const pos = target && { left: target.brand.left, top: target.brand.top, width: target.brand.width, height: target.brand.height }
  const ringSize = target ? target.logo.width : 0

  return (
    <>
      <div ref={coverRef} className="k-intro__cover k-glows" />
      <div ref={stageRef} className="k-intro__stage" data-phase={phase}>
        <LoadingGroup sealRef={sealRef} progress={progress} fast={fast} infoVisible={phase === 'loading'} sealHidden={landed} showK={reduce} breathe={phase === 'loading'} />
      </div>

      {/* rastro de bolinhas atrás do selo */}
      {TRAIL.map((_, i) => (
        <div key={i} ref={(el) => (ghostRefs.current[i] = el)} className="k-intro__abs k-intro__ghost" />
      ))}

      {target && (
        <>
          {/* círculo tracejado: o ponto onde o selo vai encaixar */}
          <div
            className={`k-intro__abs k-intro__target ${phase === 'loading' || phase === 'travel' ? 'is-on' : ''}`}
            style={{ left: target.cx - (ringSize + 8) / 2, top: target.cy - (ringSize + 8) / 2, width: ringSize + 8, height: ringSize + 8 }}
          />
          <div ref={pulseRef} className="k-intro__abs k-intro__pulse" style={{ left: target.cx - (ringSize + 6) / 2, top: target.cy - (ringSize + 6) / 2, width: ringSize + 6, height: ringSize + 6 }} />
          {showBrand && (
            <div ref={brandRef} className="k-intro__abs" style={pos}>
              <Brand variant={desktop ? 'desktop' : 'mobile'} overlay logoVisible={landed} kVisible={kVisible} nameVisible={nameVisible} />
            </div>
          )}
        </>
      )}

      <div ref={ringRef} className="k-intro__abs k-intro__ring" />
      <div ref={ring2Ref} className="k-intro__abs k-intro__ring k-intro__ring--2" />
    </>
  )
}
