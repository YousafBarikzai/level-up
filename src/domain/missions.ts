import type { Completion, GameState, Mission, MissionDay, Workload } from './types'
import { addDays, weekStart } from './dates'
import { questStatus } from './quests'
import { baseXp } from './xp'
import { hash, recommend } from './recommend'
import { templateById } from './library'
import { systemValue } from './ship'

export const WORKLOAD: Record<Workload, { label: string; count: number; minutes: number; scale: number }> = {
  light: { label: 'Light', count: 2, minutes: 20, scale: 0.6 },
  steady: { label: 'Steady', count: 3, minutes: 45, scale: 1 },
  full: { label: 'Full', count: 5, minutes: 90, scale: 1.6 },
}
export const MISSION_COINS = { mission: 4, board: 10, bonus: 8, weekly: 20 }

/** What one daily mission pays, wings included. */
export const missionCoins = (s: Pick<GameState, 'ship'>) => MISSION_COINS.mission + systemValue(s, 'wings')

type Day = Pick<GameState, 'completions' | 'quests'> & { today: string }
export interface Bonus { key: string; text: string; met: (d: { todays: Completion[]; s: GameState; today: string }) => boolean }

/** Rotating optional extra. One a day. */
export const BONUSES: Bonus[] = [
  { key: 'morning', text: 'Finish something before noon', met: ({ todays }) => todays.some((c) => new Date(c.completedAt).getHours() < 12) },
  { key: 'two-skills', text: 'Train two different skills', met: ({ todays }) => new Set(todays.flatMap((c) => c.skillIds)).size >= 2 },
  { key: 'hard', text: 'Finish one hard or epic mission', met: ({ todays }) => todays.some((c) => c.baseXp >= 100) },
  { key: 'small', text: 'Do one tiny mission', met: ({ todays }) => todays.some((c) => c.baseXp <= 25) },
  { key: 'oneoff', text: 'Clear a one-off task', met: ({ todays }) => todays.some((c) => c.rec === 'once') },
  { key: 'three', text: 'Complete three missions', met: ({ todays }) => todays.length >= 3 },
  { key: 'comeback', text: 'Return to a skill you missed this week', met: ({ todays, s, today }) => todays.some((c) => c.skillIds.some((id) => !s.completions.some((x) => x.skillIds.includes(id) && x.date < today && x.date >= addDays(today, -7)))) },
]
export const bonusFor = (date: string) => BONUSES[Math.floor(hash('bonus' + date) * BONUSES.length)]

export interface WeeklyMission { key: string; text: string; current: number; target: number; done: boolean }
export function weeklyMissions(s: GameState, today: string): WeeklyMission[] {
  const ws = weekStart(today, s.profile?.settings.weekStartsOn ?? 1)
  const wk = s.completions.filter((c) => c.date >= ws && c.date <= addDays(ws, 6))
  const k = WORKLOAD[s.prefs.workload].scale
  const all: [string, (n: number) => string, number, number][] = [
    ['days', (n) => `Be active on ${n} days`, new Set(wk.map((c) => c.date)).size, Math.min(6, Math.round(4 * k))],
    ['quests', (n) => `Complete ${n} missions`, wk.length, Math.round(10 * k)],
    ['skills', (n) => `Train ${n} different skills`, new Set(wk.flatMap((c) => c.skillIds)).size, Math.max(1, Math.min(Object.keys(s.skills).length || 1, Math.round(3 * k)))],
    ['xp', (n) => `Earn ${n} XP`, wk.reduce((t, c) => t + c.xp, 0), Math.round((300 * k) / 50) * 50],
    ['campaign', (n) => `Take ${n} campaign ${n === 1 ? 'step' : 'steps'}`, wk.filter((c) => c.questId.startsWith('camp:')).length, Math.max(1, Math.round(2 * k))],
  ]
  // "campaign" only when there is one, so a mission is always achievable
  const pool = all.filter(([key]) => key !== 'campaign' || Object.keys(s.campaigns).length > 0)
  return pool.sort((a, b) => hash(ws + a[0]) - hash(ws + b[0])).slice(0, 3)
    .map(([key, text, current, target]) => ({ key, text: text(target), current: Math.min(current, target), target, done: current >= target }))
}

export function buildMissions(s: GameState, today: string, keep: Mission[] = [], skipped: string[] = []): MissionDay {
  const w = WORKLOAD[s.prefs.workload]
  const ws = s.profile?.settings.weekStartsOn ?? 1
  const items = [...keep]
  const used = new Set([...items.map((m) => m.ref), ...skipped])
  // the player's own open quests first: overdue and main quests, then daily, then the rest
  const own = Object.values(s.quests)
    .filter((q) => !q.archived && !used.has(q.id) && questStatus(q, s.completions, today, ws) === 'available')
    .map((q) => ({ q, r: (q.dueDate && q.dueDate <= today ? 4 : 0) + (q.tier === 'main' ? 2 : 0) + (q.recurrence === 'daily' ? 1.5 : 0) - Math.max(0, baseXp(q) - 100) / 200 + hash(today + q.id) }))
    .sort((a, b) => b.r - a.r)
  const ownTarget = Math.ceil(w.count * 0.6)
  for (const { q } of own) { if (items.filter((m) => m.kind === 'quest').length >= ownTarget || items.length >= w.count) break; items.push({ id: `q-${q.id}`, kind: 'quest', ref: q.id }) }
  if (items.length < w.count) {
    for (const r of recommend(s, today, { limit: w.count - items.length, maxMinutes: w.minutes, exclude: [...used] })) items.push({ id: `t-${r.template.id}`, kind: 'template', ref: r.template.id })
  }
  return { date: today, items, skipped }
}

/** A mission is done when its quest (or library template) was completed today. */
export function missionDone(m: Mission, d: Day): boolean {
  return d.completions.some((c) => c.date === d.today &&
    (m.kind === 'quest' ? c.questId === m.ref : c.questId === `tpl:${m.ref}` || d.quests[c.questId]?.templateId === m.ref))
}
export function missionExists(m: Mission, s: Pick<GameState, 'quests' | 'completions'>, today: string): boolean {
  return m.kind === 'template' ? templateById.has(m.ref) : !!s.quests[m.ref] || missionDone(m, { ...s, today })
}

/**
 * Rewards that are currently earned for today's board and this week's missions.
 * They are paid automatically, so nothing is lost by forgetting to collect. Unfinished missions just rotate away.
 */
export function earnedClaims(s: GameState, today: string): Record<string, number> {
  const out: Record<string, number> = {}
  const ws = weekStart(today, s.profile?.settings.weekStartsOn ?? 1)
  if (s.missions?.date === today) {
    const items = s.missions.items
    const done = items.filter((m) => missionDone(m, { ...s, today }))
    for (const m of done) out[`d:${today}:${m.id}`] = missionCoins(s)
    if (items.length > 0 && done.length === items.length) out[`d:${today}:board`] = MISSION_COINS.board
    const todays = s.completions.filter((c) => c.date === today)
    if (todays.length && bonusFor(today).met({ todays, s, today })) out[`d:${today}:bonus`] = MISSION_COINS.bonus
  }
  for (const m of weeklyMissions(s, today)) if (m.done) out[`w:${ws}:${m.key}`] = MISSION_COINS.weekly
  return out
}
/** Replace today's and this week's claims with what is really earned; older ones are kept for good. */
export function syncClaims(s: GameState, today: string): Record<string, number> {
  const ws = weekStart(today, s.profile?.settings.weekStartsOn ?? 1)
  const kept = Object.fromEntries(Object.entries(s.claims).filter(([k]) => !k.startsWith(`d:${today}:`) && !k.startsWith(`w:${ws}:`)))
  return { ...kept, ...earnedClaims(s, today) }
}
