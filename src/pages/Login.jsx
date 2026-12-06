import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Logo, Button, Chip } from '../components/ui/index.jsx'
import Icon from '../components/ui/Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { traduzirErro } from '../lib/authErrors.js'
import './login.css'

export default function Login() {
  const { session, signIn, signUp, signInWithGoogle } = useAuth()
  const [modo, setModo] = useState('entrar') // 'entrar' | 'criar'
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [aviso, setAviso] = useState(null) // { tipo: 'erro' | 'ok', texto }

  if (session) return <Navigate to="/" replace />

  const criando = modo === 'criar'

  async function enviar(e) {
    e.preventDefault()
    setAviso(null)
    setCarregando(true)
    const { data, error } = criando ? await signUp(nome.trim(), email.trim(), senha) : await signIn(email.trim(), senha)
    setCarregando(false)
    if (error) return setAviso({ tipo: 'erro', texto: traduzirErro(error) })
    // Cadastro sem sessão = o Supabase mandou um e-mail de confirmação
    if (criando && !data.session) {
      setAviso({ tipo: 'ok', texto: 'Conta criada! Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, é só entrar.' })
      setModo('entrar')
      setSenha('')
    }
  }

  async function google() {
    setAviso(null)
    const { error } = await signInWithGoogle()
    if (error) setAviso({ tipo: 'erro', texto: traduzirErro(error) })
  }

  return (
    <div className="k-login">
      <section className="k-login__hero">
        <div className="k-login__brand">
          <span data-logo-slot>
            <Logo size={48} />
          </span>
          <strong>Kairo</strong>
        </div>
        <h1>
          Estude no seu <span>tempo.</span>
        </h1>
        <p>Cronômetro por matéria, metas, XP e a contagem regressiva do Enem, tudo num lugar só.</p>
        <div className="k-login__chips">
          <Chip>
            <Icon name="timer" size={14} /> Pomodoro
          </Chip>
          <Chip>
            <Icon name="trophy" size={14} /> XP e conquistas
          </Chip>
          <Chip>
            <Icon name="flag" size={14} /> Enem
          </Chip>
        </div>
      </section>

      <form className="k-login__card" onSubmit={enviar} noValidate>
        <h2>{criando ? 'Criar conta' : 'Entrar'}</h2>
        {!criando && <p className="k-login__sub">Continue de onde parou.</p>}

        {criando && (
          <label className="k-field">
            <span>Nome</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como quer ser chamado" autoComplete="given-name" required />
          </label>
        )}
        <label className="k-field">
          <span>E-mail</span>
          <input type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" autoComplete="email" autoCapitalize="none" required />
        </label>
        <label className="k-field">
          <span>Senha</span>
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••••" autoComplete={criando ? 'new-password' : 'current-password'} minLength={6} required />
        </label>

        {aviso && (
          <p className={`k-login__aviso k-login__aviso--${aviso.tipo}`} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>
            {aviso.texto}
          </p>
        )}

        <Button type="submit" block disabled={carregando}>
          {carregando ? 'Aguarde…' : criando ? 'Criar conta' : 'Entrar'}
        </Button>

        <div className="k-login__ou">
          <span>ou</span>
        </div>

        <Button type="button" variant="ghost" block onClick={google}>
          <span className="k-gicon">G</span> Continuar com Google
        </Button>

        <p className="k-login__troca">
          {criando ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
          <button
            type="button"
            onClick={() => {
              setModo(criando ? 'entrar' : 'criar')
              setAviso(null)
            }}
          >
            {criando ? 'Entrar' : 'Criar conta'}
          </button>
        </p>
      </form>
    </div>
  )
}
