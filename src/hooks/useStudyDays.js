import { useEffect, useMemo, useState } from 'react'
import { timeZone } from '../context/ProfileContext.jsx'
import { useTimer } from '../context/TimerContext.jsx'
import { supabase } from '../lib/supabase.js'
import { isoDate } from '../lib/week.js'

// Tempo estudado por dia e por matéria: { 'AAAA-MM-DD': { total, by: { idDaMatéria: segundos } } }
// O dia de hoje vem do cronômetro, que está sempre em dia.
export default function useStudyDays(count = 62) {
  const timer = useTimer()
  const [rows, setRows] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.rpc('daily_totals', { tz: timeZone(), days: count }).then(({ data }) => {
      setRows(data ?? [])
      setLoaded(true)
    })
  }, [count])

  const days = useMemo(() => {
    const map = {}
    const todayKey = isoDate(new Date())
    const put = (day, sid, sec) => {
      const d = (map[day] ??= { total: 0, by: {} })
      d.total += sec
      d.by[sid ?? 'other'] = (d.by[sid ?? 'other'] ?? 0) + sec
    }
    for (const r of rows) if (r.day !== todayKey) put(r.day, r.subject_id, Number(r.seconds))
    for (const [sid, sec] of Object.entries(timer.today)) put(todayKey, sid, sec)
    return map
  }, [rows, timer.today])

  return { days, loaded }
}

// Soma de um período (lista de datas), opcionalmente de uma matéria só
export function sumDays(days, keys, subjectId) {
  let sec = 0
  for (const k of keys) {
    const d = days[k]
    if (d) sec += subjectId ? (d.by[subjectId] ?? 0) : d.total
  }
  return sec
}
