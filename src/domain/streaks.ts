import type { Completion } from './types'
import { addDays } from './dates'

/** Distinct set of local dates with at least one completion. */
export function activeDates(completions: Completion[]): Set<string> {
  return new Set(completions.map((c) => c.date))
}

/**
 * Current streak: active days in a row ending today. If today has no completion yet, the streak is
 * still alive if yesterday was active (pending). Rest days are skipped over: they never break the
 * streak and never add to it.
 */
export function currentStreak(completions: Completion[], today: string, rest: readonly string[] = []): number {
  const days = activeDates(completions)
  const resting = new Set(rest)
  let cursor = days.has(today) ? today : addDays(today, -1)
  let n = 0
  for (;;) {
    if (days.has(cursor)) n++
    else if (!resting.has(cursor)) break
    cursor = addDays(cursor, -1)
  }
  return n
}

export function longestStreak(completions: Completion[], rest: readonly string[] = []): number {
  const days = [...activeDates(completions)].sort()
  const resting = new Set(rest)
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const d of days) {
    let next = prev && addDays(prev, 1)
    while (next && next < d && resting.has(next)) next = addDays(next, 1)
    run = next === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** Streak length that *would* apply for a completion made today (includes today). */
export function streakIfCompletedToday(completions: Completion[], today: string, rest: readonly string[] = []): number {
  const n = currentStreak(completions, today, rest)
  return activeDates(completions).has(today) ? n : n + 1
}

/** Longest break treated as rest automatically with the starting shield. Better shields cover longer breaks. */
export const AUTO_REST_DAYS = 7

/** Missed days since the last active day that should be recorded as rest (never a punishment). */
export function autoRestDays(completions: Completion[], today: string, rest: readonly string[] = [], cover = AUTO_REST_DAYS): string[] {
  const past = [...activeDates(completions)].filter((d) => d < today).sort()
  const last = past[past.length - 1]
  if (!last) return []
  const gap: string[] = []
  for (let d = addDays(last, 1); d < today; d = addDays(d, 1)) {
    gap.push(d)
    if (gap.length > cover) return []
  }
  return gap.filter((d) => !rest.includes(d))
}
