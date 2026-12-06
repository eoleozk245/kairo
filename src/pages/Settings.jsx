import { GlassCard, Button } from '../components/ui/index.jsx'
import { useAuth } from '../context/AuthContext.jsx'

// Versão provisória: só mostra a conta e o botão Sair.
// As configurações completas entram na etapa de Configurações.
export default function Settings() {
  const { user, signOut } = useAuth()
  return (
    <>
      <div className="k-page-head">
        <h1 className="k-title">Configurações</h1>
        <p>Perfil, estudo e aparência</p>
      </div>
      <GlassCard style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <p className="k-label">Conta</p>
          <p style={{ marginTop: 4, fontWeight: 600 }}>{user?.email}</p>
        </div>
        <Button variant="ghost" onClick={signOut}>
          Sair
        </Button>
      </GlassCard>
    </>
  )
}
