import { Outlet } from 'react-router-dom'
import useMediaQuery, { DESKTOP_QUERY } from '../../hooks/useMediaQuery.js'
import Sidebar from './Sidebar.jsx'
import MobileHeader from './MobileHeader.jsx'
import TabBar from './TabBar.jsx'
import './layout.css'

// Computador: menu lateral. Celular: cabeçalho fixo + barra de abas.
// Só um dos dois é montado, assim existe apenas uma logo na tela.
export default function AppShell() {
  const desktop = useMediaQuery(DESKTOP_QUERY)
  return (
    <div className="k-shell">
      {desktop ? <Sidebar /> : <MobileHeader />}
      <main className="k-content">
        <Outlet />
      </main>
      {!desktop && <TabBar />}
    </div>
  )
}
