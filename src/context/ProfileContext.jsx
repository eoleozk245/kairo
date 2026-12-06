import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { levelFromXp, xpToNextLevel } from '../lib/xp.js'
import { useAuth } from './AuthContext.jsx'

const EMPTY = { name: 'Estudante', xp: 0, preferences: {} }
const COLUMNS = 'name, xp, daily_goal_minutes, weekly_goal_minutes, enem_date, preferences'

export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

const ProfileContext = createContext(null)

export function ProfileProvider({ children }) {
  const { user } = useAuth()
  const [row, setRow] = useState(null)
  const [ready, setReady] = useState(false)
  const rowRef = useRef(null)
  rowRef.current = row

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const [{ data }, streak] = await Promise.all([supabase.from('profiles').select(COLUMNS).eq('id', user.id).single(), supabase.rpc('study_streak', { tz: timeZone() })])
    if (!data) return data
    const s = streak.data?.[0]
    return { ...data, streak: s?.current_days ?? 0, best_streak: s?.best_days ?? 0 }
  }, [user])

  useEffect(() => {
    if (!supabase || !user) {
      setRow(null)
      setReady(false)
      return
    }
    setReady(false)
    let cancelado = false
    load().then((data) => {
      if (cancelado) return
      setRow(data ?? null)
      setReady(true) // pronto também se der erro: o site abre com valores iniciais
    })
    return () => {
      cancelado = true
    }
  }, [user, load])

  // Lê o perfil de novo (ex.: depois de ganhar XP)
  const refresh = useCallback(async () => {
    const data = await load()
    if (data) setRow(data)
  }, [load])

  // Junta as novas preferências com as que já existem e salva
  const updatePreferences = useCallback(
    async (patch) => {
      if (!supabase || !user) return
      const merged = { ...(rowRef.current?.preferences ?? {}), ...patch }
      setRow((r) => ({ ...(r ?? EMPTY), preferences: merged }))
      const { error } = await supabase.from('profiles').update({ preferences: merged }).eq('id', user.id)
      if (error) console.error('Não foi possível salvar as preferências', error.message)
    },
    [user],
  )

  // Colunas do perfil que o usuário pode mudar (metas, data do Enem, nome)
  const updateProfile = useCallback(
    async (patch) => {
      if (!supabase || !user) return { error: new Error('sem sessão') }
      const { error } = await supabase.from('profiles').update(patch).eq('id', user.id)
      if (!error) setRow((r) => ({ ...(r ?? EMPTY), ...patch }))
      return { error }
    },
    [user],
  )

  const value = useMemo(() => {
    const p = row ?? EMPTY
    return {
      ...p,
      preferences: p.preferences ?? {},
      name: p.name.split(' ')[0],
      fullName: p.name,
      level: levelFromXp(p.xp),
      xpToNext: xpToNextLevel(p.xp),
      streak: p.streak ?? 0,
      bestStreak: p.best_streak ?? 0,
      loaded: row !== null,
      ready,
      refresh,
      updatePreferences,
      updateProfile,
    }
  }, [row, ready, refresh, updatePreferences, updateProfile])

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export const useProfile = () => useContext(ProfileContext)

export const formatXp = (n) => n.toLocaleString('pt-BR')
