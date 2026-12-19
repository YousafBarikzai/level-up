import type { Difficulty, Quest } from './types'

export const DIFFICULTY_XP: Record<Difficulty, number> = {
  trivial: 10,
  easy: 25,
  medium: 50,
  hard: 100,
  epic: 250,
}

export const DIFFICULTIES: Difficulty[] = ['trivial', 'easy', 'medium', 'hard', 'epic']

export const STREAK_BONUS_PER_DAY = 0.02
export const STREAK_BONUS_CAP = 0.3

export function baseXp(q: Pick<Quest, 'difficulty' | 'customXp'>): number {
  if (q.customXp && q.customXp > 0) return Math.round(q.customXp)
  return DIFFICULTY_XP[q.difficulty]
}

/** Streak bonus multiplier (1.0 – 1.3) for the streak length *including* today. */
export function streakMultiplier(streakDays: number): number {
  const bonus = Math.min(STREAK_BONUS_CAP, Math.max(0, streakDays) * STREAK_BONUS_PER_DAY)
  return 1 + bonus
}

export function awardedXp(base: number, streakDays: number): number {
  return Math.round(base * streakMultiplier(streakDays))
}
