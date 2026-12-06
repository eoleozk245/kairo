import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ProfileProvider } from './context/ProfileContext.jsx'
import AppShell from './components/layout/AppShell.jsx'
import PageStub from './pages/PageStub.jsx'
import More from './pages/More.jsx'

// HashRouter: as rotas funcionam também no GitHub Pages (URL com #/...)
export default function App() {
  return (
    <ProfileProvider>
      <HashRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<PageStub title="Dashboard" subtitle="Seu resumo de estudo" />} />
            <Route path="cronometro" element={<PageStub title="Cronômetro" subtitle="Pomodoro ou modo livre" />} />
            <Route path="materias" element={<PageStub title="Matérias" subtitle="Livros do 3º ano e conteúdo completo do Enem" />} />
            <Route path="cronograma" element={<PageStub title="Cronograma" subtitle="Sua semana de estudo" />} />
            <Route path="anotacoes" element={<PageStub title="Anotações" subtitle="Resumos e dúvidas por matéria" />} />
            <Route path="metas" element={<PageStub title="Metas" subtitle="Semana, mês e meta diária" />} />
            <Route path="conquistas" element={<PageStub title="Conquistas" subtitle="Nível, XP e medalhas" />} />
            <Route path="enem" element={<PageStub title="Enem" subtitle="Contagem regressiva e plano" />} />
            <Route path="configuracoes" element={<PageStub title="Configurações" subtitle="Perfil, estudo e aparência" />} />
            <Route path="mais" element={<More />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ProfileProvider>
  )
}
