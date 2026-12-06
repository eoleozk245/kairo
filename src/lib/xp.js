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
