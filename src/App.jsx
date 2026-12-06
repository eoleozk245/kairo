import { useState } from 'react'
import { Logo, GlassCard, ProgressBar, ProgressRing, Chip, Button, Toggle } from './components/ui/index.jsx'

// Página temporária só para conferir os componentes base contra o Figma.
// Na etapa 2 ela é trocada pelo layout com menu e rotas.
export default function App() {
  const [on, setOn] = useState(true)
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '32px 20px', display: 'grid', gap: 16 }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Logo size={44} />
        <div>
          <strong style={{ fontSize: 18 }}>Kairo</strong>
          <p className="k-dim" style={{ fontSize: 12 }}>estude no seu tempo</p>
        </div>
      </header>

      <h1 className="k-title">Componentes base</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        <GlassCard>
          <p className="k-label">Hoje</p>
          <p style={{ fontSize: 28, fontWeight: 800 }}>2h 35min</p>
          <p style={{ color: 'var(--green)', fontSize: 12 }}>+18 min vs. ontem</p>
        </GlassCard>

        <GlassCard style={{ display: 'grid', placeItems: 'center' }}>
          <ProgressRing value={0.72} size={120}>
            <strong style={{ fontSize: 22 }}>72%</strong>
          </ProgressRing>
        </GlassCard>

        <GlassCard style={{ display: 'grid', gap: 10 }}>
          <ProgressBar value={0.84} />
          <ProgressBar value={0.75} />
          <ProgressBar value={0.5} color="var(--lime)" />
        </GlassCard>
      </div>

      <GlassCard style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Chip green>Enem em 331 dias</Chip>
        <Chip>Pomodoro</Chip>
        <Button>Iniciar estudo</Button>
        <Button variant="ghost">Continuar com Google</Button>
        <Toggle checked={on} onChange={setOn} label="Animações" />
      </GlassCard>
    </main>
  )
}
