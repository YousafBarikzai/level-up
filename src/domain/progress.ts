import type { Boss, Completion, GameState, Quest } from './types'
import { levelFromXp, type LevelInfo } from './levels'
import { bossBonusXp } from './bosses'

type XpState = { completions: Completion[]; bosses?: Record<string, Boss>; quests?: Record<string, Quest>; restDays?: string[] }

/** Player XP = every completion once + rewards of defeated bosses. All derived from the log. */
export function playerXp(completions: Completion[], extra?: Omit<XpState, 'completions'>): number {
  const base = completions.reduce((s, c) => s + c.xp, 0)
  if (!extra?.bosses) return base
  return base + bossBonusXp({ bosses: extra.bosses, completions, quests: extra.quests ?? {}, restDays: extra.restDays })
}

export const totalXp = (s: XpState) => playerXp(s.completions, { bosses: s.bosses, quests: s.quests, restDays: s.restDays })

/** Skill XP: every linked skill receives the full awarded XP. */
export function skillXpMap(completions: Completion[]): Record<string, number> {
  const m: Record<string, number> = {}
  for (const c of completions) for (const id of c.skillIds) m[id] = (m[id] ?? 0) + c.xp
  return m
}

export function playerLevel(s: XpState): LevelInfo {
  return levelFromXp(totalXp(s))
}

export function skillLevel(completions: Completion[], skillId: string): LevelInfo {
  return levelFromXp(skillXpMap(completions)[skillId] ?? 0)
}

export interface LevelSnapshot {
  player: number
  skills: Record<string, number>
}

export function snapshotLevels(state: Pick<GameState, 'completions' | 'skills'> & Partial<Pick<GameState, 'bosses' | 'quests' | 'restDays'>>): LevelSnapshot {
  const xp = skillXpMap(state.completions)
  const skills: Record<string, number> = {}
  for (const id of Object.keys(state.skills)) skills[id] = levelFromXp(xp[id] ?? 0).level
  return { player: playerLevel(state).level, skills }
}
