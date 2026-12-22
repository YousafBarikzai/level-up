import type { Completion, GameState } from './types'
import { addDays, parseLocalDate, weekStart } from './dates'
import { currentStreak, longestStreak } from './streaks'

export interface DayCell { date: string; xp: number; count: number; rest: boolean; future: boolean; level: 0 | 1 | 2 | 3 | 4 }

export function byDate(completions: Completion[]): Map<string, { xp: number; count: number }> {
  const m = new Map<string, { xp: number; count: number }>()
  for (const c of completions) { const d = m.get(c.date) ?? { xp: 0, count: 0 }; d.xp += c.xp; d.count++; m.set(c.date, d) }
  return m
}

/** Whole weeks ending with the current one, oldest first. Intensity is relative to the player's own typical day. */
export function activityCalendar(s: GameState, today: string, weeks = 16): DayCell[][] {
  const ws = s.profile?.settings.weekStartsOn ?? 1
  const map = byDate(s.completions)
  const active = [...map.values()].map((d) => d.xp).sort((a, b) => a - b)
  const q = (p: number) => active[Math.floor((active.length - 1) * p)] ?? 0
  const cuts = [q(0.25), q(0.5), q(0.8)]
  const rest = new Set(s.restDays)
  const start = addDays(weekStart(today, ws), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, i): DayCell => {
    const date = addDays(start, w * 7 + i)
    const d = map.get(date)
    const level = !d ? 0 : d.xp <= cuts[0] ? 1 : d.xp <= cuts[1] ? 2 : d.xp <= cuts[2] ? 3 : 4
    return { date, xp: d?.xp ?? 0, count: d?.count ?? 0, rest: rest.has(date), future: date > today, level }
  }))
}

export interface WeekPoint { start: string; xp: number; count: number; days: number }
export function weeklyHistory(s: GameState, today: string, weeks = 8): WeekPoint[] {
  const cur = weekStart(today, s.profile?.settings.weekStartsOn ?? 1)
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(cur, -7 * (weeks - 1 - i)); const end = addDays(start, 6)
    const c = s.completions.filter((x) => x.date >= start && x.date <= end)
    return { start, xp: c.reduce((t, x) => t + x.xp, 0), count: c.length, days: new Set(c.map((x) => x.date)).size }
  })
}

export function topActivities(completions: Completion[], n = 5): { title: string; count: number; xp: number }[] {
  const m = new Map<string, { title: string; count: number; xp: number }>()
  for (const c of completions) { const e = m.get(c.questTitle) ?? { title: c.questTitle, count: 0, xp: 0 }; e.count++; e.xp += c.xp; m.set(c.questTitle, e) }
  return [...m.values()].sort((a, b) => b.xp - a.xp).slice(0, n)
}

export const DAY_PARTS = ['Morning', 'Afternoon', 'Evening', 'Night'] as const
export function rhythm(completions: Completion[]): { parts: number[]; bestPart?: string; bestDay?: string } {
  const parts = [0, 0, 0, 0]
  const wd = Array(7).fill(0) as number[]
  for (const c of completions) {
    const h = new Date(c.completedAt).getHours()
    parts[h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 22 ? 2 : 3]++
    wd[parseLocalDate(c.date).getDay()] += c.xp
  }
  if (!completions.length) return { parts }
  return {
    parts, bestPart: DAY_PARTS[parts.indexOf(Math.max(...parts))],
    bestDay: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][wd.indexOf(Math.max(...wd))],
  }
}

export interface Records { bestDayXp: number; bestDay?: string; bestDayCount: number; bestWeekXp: number; longest: number; current: number; activeDays: number; biggest?: Completion }
export function records(s: GameState, today: string): Records {
  const map = byDate(s.completions)
  let bestDay: string | undefined; let bestDayXp = 0; let bestDayCount = 0
  const weeks: Record<string, number> = {}
  for (const [d, v] of map) {
    if (v.xp > bestDayXp) { bestDayXp = v.xp; bestDay = d }
    bestDayCount = Math.max(bestDayCount, v.count)
    const w = weekStart(d, s.profile?.settings.weekStartsOn ?? 1); weeks[w] = (weeks[w] ?? 0) + v.xp
  }
  return {
    bestDayXp, bestDay, bestDayCount, bestWeekXp: Math.max(0, ...Object.values(weeks)), activeDays: map.size,
    longest: longestStreak(s.completions, s.restDays), current: currentStreak(s.completions, today, s.restDays),
    biggest: s.completions.reduce<Completion | undefined>((b, c) => (!b || c.xp > b.xp ? c : b), undefined),
  }
}

export interface GoalView { key: 'dailyQuests' | 'weeklyDays' | 'weeklyXp'; label: string; current: number; target: number }
export function goalViews(s: GameState, today: string): GoalView[] {
  const wk = weeklyHistory(s, today, 1)[0]
  return [
    { key: 'dailyQuests', label: 'Missions today', current: s.completions.filter((c) => c.date === today).length, target: s.goals.dailyQuests },
    { key: 'weeklyDays', label: 'Active days', current: wk.days, target: s.goals.weeklyDays },
    { key: 'weeklyXp', label: 'XP this week', current: wk.xp, target: s.goals.weeklyXp },
  ]
}
