import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from './AuthContext.jsx'

const SubjectsContext = createContext(null)
const COLUMNS = 'id, name, color, total_chapters, current_chapter, position'

// Matérias do usuário (as 9 do Enem nascem junto com a conta)
export function SubjectsProvider({ children }) {
  const { user } = useAuth()
  const [subjects, setSubjects] = useState([])
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    if (!supabase || !user) return
    const { data } = await supabase.from('subjects').select(COLUMNS).order('position')
    setSubjects(data ?? [])
    setLoaded(true)
  }, [user])

  useEffect(() => {
    reload()
  }, [reload])

  // Cada ação devolve { error } (null quando deu certo)
  const addSubject = useCallback(
    async ({ name, color, total_chapters }) => {
      const position = subjects.reduce((m, s) => Math.max(m, s.position), 0) + 1
      const row = { id: crypto.randomUUID(), name, color, total_chapters, current_chapter: 0, position }
      const { data, error } = await supabase.from('subjects').insert(row).select(COLUMNS).single()
      if (error) return { error }
      setSubjects((l) => [...l, data ?? row])
      return { error: null }
    },
    [subjects],
  )

  const updateSubject = useCallback(async (id, patch) => {
    const { data, error } = await supabase.from('subjects').update(patch).eq('id', id).select(COLUMNS).single()
    if (error) return { error }
    setSubjects((l) => l.map((s) => (s.id === id ? { ...s, ...(data ?? patch) } : s)))
    return { error: null }
  }, [])

  const removeSubject = useCallback(async (id) => {
    const { error } = await supabase.from('subjects').delete().eq('id', id)
    if (error) return { error }
    setSubjects((l) => l.filter((s) => s.id !== id))
    return { error: null }
  }, [])

  const value = useMemo(() => ({ subjects, loaded, reload, addSubject, updateSubject, removeSubject }), [subjects, loaded, reload, addSubject, updateSubject, removeSubject])
  return <SubjectsContext.Provider value={value}>{children}</SubjectsContext.Provider>
}

export const useSubjects = () => useContext(SubjectsContext)
