import { supabase } from './supabase.js'
import { toast } from './toast.js'

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

// Dá XP uma única vez por "ref" (capítulo, meta, conquista...). Devolve true se ganhou agora.
export async function awardXp(reason, points, ref) {
  if (!supabase || points <= 0) return false
  const { error } = await supabase.from('xp_events').insert({ id: crypto.randomUUID(), reason, points, ref })
  if (error) {
    if (error.code !== '23505') console.error('Não consegui registrar o XP', error.message)
    return false
  }
  return true
}

// Número de cada tipo de conquista, a partir das estatísticas do banco
export function statValue(type, s) {
  switch (type) {
    case 'session_minutes': return Math.floor(s.max_session_seconds / 60)
    case 'day_minutes': return Math.floor(s.max_day_seconds / 60)
    case 'streak_days': return s.best_streak
    case 'chapters_done': return s.chapters_done
    case 'early_session': return s.early_sessions
    case 'late_session': return s.late_sessions
    case 'total_hours': return Math.floor(s.total_seconds / 3600)
    case 'total_sessions': return s.total_sessions
    case 'pomodoros': return s.pomodoros
    case 'notes': return s.notes
    case 'goals_done': return s.goals_done
    case 'perfect_mock': return s.perfect_mocks
    default: return 0
  }
}

export async function loadAchievements() {
  const [defs, mine, stats] = await Promise.all([
    supabase.from('achievements').select('id, title, description, icon, xp_reward, criteria_type, criteria_target, position').order('position'),
    supabase.from('user_achievements').select('achievement_id, unlocked_at'),
    supabase.rpc('achievement_stats', { tz: tz() }),
  ])
  return { defs: defs.data ?? [], unlocked: new Set((mine.data ?? []).map((r) => r.achievement_id)), stats: stats.data?.[0] ?? null }
}

// Confere as conquistas e destrava as novas (cada uma só uma vez). Devolve as que acabaram de abrir.
export async function syncAchievements() {
  if (!supabase) return []
  const { defs, unlocked, stats } = await loadAchievements()
  if (!stats) return []
  const fresh = []
  for (const a of defs) {
    if (unlocked.has(a.id) || statValue(a.criteria_type, stats) < a.criteria_target) continue
    const { error } = await supabase.from('user_achievements').insert({ achievement_id: a.id })
    if (error) continue // 23505: já estava aberta
    await awardXp(`Conquista: ${a.title}`, a.xp_reward, `ach:${a.id}`)
    fresh.push(a)
    toast(`Conquista desbloqueada: ${a.title} (+${a.xp_reward} XP)`, 'xp')
  }
  return fresh
}
