import { GlassCard } from '../components/ui/index.jsx'

// Tela provisória: cada uma é trocada pela tela real na sua etapa.
export default function PageStub({ title, subtitle }) {
  return (
    <>
      <div className="k-page-head">
        <h1 className="k-title">{title}</h1>
        <p>{subtitle}</p>
      </div>
      <GlassCard>
        <p className="k-label">Em construção</p>
        <p className="k-dim" style={{ marginTop: 6 }}>
          Esta tela entra numa das próximas etapas.
        </p>
      </GlassCard>
    </>
  )
}
