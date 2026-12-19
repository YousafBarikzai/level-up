/** XP needed to go from level L to L+1. */
export function xpForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.5))
}

/** Cumulative XP required to *reach* `level` (level 1 = 0). */
const cumulative: number[] = [0, 0] // index = level
export function xpToReach(level: number): number {
  while (cumulative.length <= level) {
    const l = cumulative.length - 1
    cumulative.push(cumulative[l] + xpForLevel(l))
  }
  return cumulative[Math.max(1, level)]
}

export interface LevelInfo {
  level: number
  xpIntoLevel: number
  xpForNext: number
  xpRemaining: number
  progress: number // 0..1
  totalXp: number
}

export function levelFromXp(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp))
  let level = 1
  while (xpToReach(level + 1) <= xp) level++
  const xpIntoLevel = xp - xpToReach(level)
  const xpForNext = xpForLevel(level)
  return {
    level,
    xpIntoLevel,
    xpForNext,
    xpRemaining: xpForNext - xpIntoLevel,
    progress: xpForNext ? xpIntoLevel / xpForNext : 0,
    totalXp: xp,
  }
}

export const RANKS: { level: number; title: string }[] = [
  { level: 1, title: 'Novice' },
  { level: 3, title: 'Apprentice' },
  { level: 6, title: 'Adept' },
  { level: 10, title: 'Challenger' },
  { level: 15, title: 'Vanguard' },
  { level: 20, title: 'Expert' },
  { level: 30, title: 'Master' },
  { level: 40, title: 'Grandmaster' },
  { level: 50, title: 'Legend' },
  { level: 75, title: 'Mythic' },
  { level: 100, title: 'Ascendant' },
]

export function rankForLevel(level: number): string {
  let title = RANKS[0].title
  for (const r of RANKS) if (level >= r.level) title = r.title
  return title
}

export const GOLD_LEVELS = [5, 10, 25, 50, 75, 100]
export const isMilestoneLevel = (level: number) => GOLD_LEVELS.includes(level)
