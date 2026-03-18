export type Difficulty = 'easy' | 'medium' | 'hard'

export function xpForSkill(difficulty: Difficulty, base = 100) {
  const mult = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 1.5 : 2
  return Math.round(base * mult)
}

export function levelFromXp(xp: number) {
  // Simple early curve; can be swapped later.
  // L1: 0-499, L2: 500-1199, L3: 1200-2199 ...
  if (xp < 500) return 1
  if (xp < 1200) return 2
  if (xp < 2200) return 3
  if (xp < 3500) return 4
  if (xp < 5200) return 5
  return 6 + Math.floor((xp - 5200) / 2500)
}

export function rankFromXp(xp: number) {
  if (xp < 500) return 'E'
  if (xp < 1500) return 'D'
  if (xp < 3500) return 'C'
  if (xp < 7000) return 'B'
  if (xp < 12000) return 'A'
  return 'S'
}
