import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { ProfileProvider } from './context/ProfileContext.jsx'
import { SubjectsProvider } from './context/SubjectsContext.jsx'
import { TimerProvider } from './context/TimerContext.jsx'
import AppShell from './components/layout/AppShell.jsx'
import RequireAuth from './components/layout/RequireAuth.jsx'
import PageStub from './pages/PageStub.jsx'
import Login from './pages/Login.jsx'
import Timer from './pages/Timer.jsx'
import More from './pages/More.jsx'
import Settings from './pages/Settings.jsx'

// HashRouter: as rotas funcionam também no GitHub Pages (URL com #/...)
export default function App() {
  return (
    <AuthProvider>
      <ProfileProvider>
        <HashRouter>
          <Routes>
            <Route path="login" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <SubjectsProvider>
                    <TimerProvider>
                      <AppShell />
                    </TimerProvider>
                  </SubjectsProvider>
                </RequireAuth>
              }
            >
              <Route index element={<PageStub title="Dashboard" subtitle="Seu resumo de estudo" />} />
              <Route path="cronometro" element={<Timer />} />
              <Route path="materias" element={<PageStub title="Matérias" subtitle="Livros do 3º ano e conteúdo completo do Enem" />} />
              <Route path="cronograma" element={<PageStub title="Cronograma" subtitle="Sua semana de estudo" />} />
              <Route path="anotacoes" element={<PageStub title="Anotações" subtitle="Resumos e dúvidas por matéria" />} />
              <Route path="metas" element={<PageStub title="Metas" subtitle="Semana, mês e meta diária" />} />
              <Route path="conquistas" element={<PageStub title="Conquistas" subtitle="Nível, XP e medalhas" />} />
              <Route path="enem" element={<PageStub title="Enem" subtitle="Contagem regressiva e plano" />} />
              <Route path="configuracoes" element={<Settings />} />
              <Route path="mais" element={<More />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ProfileProvider>
    </AuthProvider>
  )
}
