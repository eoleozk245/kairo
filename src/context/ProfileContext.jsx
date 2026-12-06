import { createContext, useContext } from 'react'

// Por enquanto são valores iniciais de uma conta nova.
// Na etapa do Supabase isto passa a ler a tabela `profiles`.
const DEFAULT_PROFILE = {
  name: 'Léo',
  level: 1,
  xp: 0,
  xpToNext: 100,
  streak: 0,
}

const ProfileContext = createContext(DEFAULT_PROFILE)

export function ProfileProvider({ children }) {
  return <ProfileContext.Provider value={DEFAULT_PROFILE}>{children}</ProfileContext.Provider>
}

export const useProfile = () => useContext(ProfileContext)

export const formatXp = (n) => n.toLocaleString('pt-BR')
