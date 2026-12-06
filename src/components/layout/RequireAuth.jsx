import { Navigate } from 'react-router-dom'
import { Logo } from '../ui/index.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { supabaseConfigured } from '../../lib/supabase.js'

// Só deixa passar quem está logado. Quem não está vai para /login.
export default function RequireAuth({ children }) {
  const { session } = useAuth()

  if (!supabaseConfigured) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
        <div style={{ display: 'grid', gap: 12, justifyItems: 'center', maxWidth: 420 }}>
          <Logo size={48} />
          <h1 className="k-title">Falta configurar o Supabase</h1>
          <p className="k-dim">
            Copie o arquivo <code>.env.example</code> para <code>.env</code> e preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
          </p>
        </div>
      </div>
    )
  }

  // Ainda descobrindo se há login: mostra só o selo (a animação de abertura entra na etapa 4)
  if (session === undefined) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Logo size={72} glow kVisible={false} />
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />
  return children
}
