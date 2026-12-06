import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from './AuthContext.jsx'

const SubjectsContext = createContext(null)

// Matérias do usuário (as 9 do Enem nascem junto com a conta)
export function SubjectsProvider({ children }) {
  const { user } = useAuth()
  const [subjects, setSubjects] = useState([])
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    if (!supabase || !user) return
    const { data } = await supabase.from('subjects').select('id, name, color, total_chapters, current_chapter, position').order('position')
    setSubjects(data ?? [])
    setLoaded(true)
  }, [user])

  useEffect(() => {
    reload()
  }, [reload])

  const value = useMemo(() => ({ subjects, loaded, reload }), [subjects, loaded, reload])
  return <SubjectsContext.Provider value={value}>{children}</SubjectsContext.Provider>
}

export const useSubjects = () => useContext(SubjectsContext)
