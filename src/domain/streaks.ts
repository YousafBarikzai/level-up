import type { Completion } from './types'
import { addDays } from './dates'

/** Distinct set of local dates with at least one completion. */
export function activeDates(completions: Completion[]): Set<string> {
  return new Set(completions.map((c) => c.date))
}

/**
 * Current streak: consecutive active days ending today. If today has no
 * completion yet, the streak is still alive if yesterday was active (pending).
 */
export function currentStreak(completions: Completion[], today: string): number {
  const days = activeDates(completions)
  let cursor = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(cursor)) {
    n++
    cursor = addDays(cursor, -1)
  }
  return n
}

export function longestStreak(completions: Completion[]): number {
  const days = [...activeDates(completions)].sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** Streak length that *would* apply for a completion made today (includes today). */
export function streakIfCompletedToday(completions: Completion[], today: string): number {
  const days = activeDates(completions)
  if (days.has(today)) return currentStreak(completions, today)
  return currentStreak(completions, today) + 1
}
