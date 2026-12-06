import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import useMediaQuery, { DESKTOP_QUERY } from '../../hooks/useMediaQuery.js'
import { useProfile } from '../../context/ProfileContext.jsx'
import Toaster from '../ui/Toaster.jsx'
import Intro from '../../intro/Intro.jsx'
import { beginIntro, endIntro } from '../../intro/reveal.js'
import Sidebar from './Sidebar.jsx'
import MobileHeader from './MobileHeader.jsx'
import TabBar from './TabBar.jsx'
import './layout.css'

// Computador: menu lateral. Celular: cabeçalho fixo + barra de abas.
// Só um dos dois é montado, assim existe apenas uma logo na tela.
// A animação de abertura roda sempre que o site abre (inclusive logo depois do login).
export default function AppShell() {
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const { ready } = useProfile()
  // avisa as telas, antes de desenharem, que a abertura vai rodar (números esperam a onda)
  const [introDone, setIntroDone] = useState(() => {
    beginIntro()
    return false
  })
  return (
    <div className="k-shell">
      {desktop ? <Sidebar /> : <MobileHeader />}
      <main className="k-content">
        <Outlet />
      </main>
      {!desktop && <TabBar />}
      <Toaster />
      {!introDone && <Intro ready={ready} onDone={() => {
          endIntro()
          setIntroDone(true)
        }} />}
    </div>
  )
}
