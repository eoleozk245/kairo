// Nível a partir do XP total. A fórmula é daqui: fácil de ajustar depois.
// Nível 1 = 0 XP, nível 2 = 100, nível 3 = 300, nível 4 = 600, nível 5 = 1000...
export const xpAtLevel = (n) => 50 * (n - 1) * n

export function levelFromXp(xp) {
  let n = 1
  while (xpAtLevel(n + 1) <= xp) n++
  return n
}

// XP necessário para chegar no próximo nível (o "2.000" de "1.240 / 2.000 XP")
export const xpToNextLevel = (xp) => xpAtLevel(levelFromXp(xp) + 1)

// Títulos dos níveis (do 1 em diante; depois do último, repete o último)
const TITLES = ['Iniciante', 'Curioso', 'Aprendiz', 'Persistente', 'Estudante dedicado', 'Focado', 'Mestre do foco', 'Veterano', 'Mente de aço', 'Lenda do Enem']
export const levelTitle = (n) => TITLES[Math.min(n, TITLES.length) - 1]
// Foco total vem do próprio nível seguinte
