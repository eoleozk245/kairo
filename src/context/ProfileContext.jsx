import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { levelFromXp, xpToNextLevel } from '../lib/xp.js'
import { useAuth } from './AuthContext.jsx'

const EMPTY = { name: 'Estudante', xp: 0 }

const ProfileContext = createContext(null)

export function ProfileProvider({ children }) {
  const { user } = useAuth()
  const [row, setRow] = useState(null)

  useEffect(() => {
    if (!supabase || !user) {
      setRow(null)
      return
    }
    let cancelado = false
    supabase
      .from('profiles')
      .select('name, xp, daily_goal_minutes, weekly_goal_minutes, enem_date, preferences')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (!cancelado) setRow(data)
      })
    return () => {
      cancelado = true
    }
  }, [user])

  const value = useMemo(() => {
    const p = row ?? EMPTY
    return {
      ...p,
      name: p.name.split(' ')[0],
      fullName: p.name,
      level: levelFromXp(p.xp),
      xpToNext: xpToNextLevel(p.xp),
      streak: 0, // calculado das sessões de estudo, a partir da etapa do Dashboard
      loaded: row !== null,
    }
  }, [row])

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export const useProfile = () => useContext(ProfileContext)

export const formatXp = (n) => n.toLocaleString('pt-BR')
