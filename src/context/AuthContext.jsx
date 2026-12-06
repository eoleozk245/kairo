import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'

// session: undefined = ainda carregando, null = sem login, objeto = logado
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => setSession(nova))
    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
      signUp: (name, email, password) =>
        supabase.auth.signUp({ email, password, options: { data: { name } } }),
      // Volta para a própria página do site (funciona local e no GitHub Pages)
      signInWithGoogle: () =>
        supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin + window.location.pathname },
        }),
      signOut: () => supabase.auth.signOut(),
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
