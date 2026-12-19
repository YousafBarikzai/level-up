import type { Completion, GameState } from './types'
import { levelFromXp, type LevelInfo } from './levels'

/** Player XP counts each completion once. */
export function playerXp(completions: Completion[]): number {
  return completions.reduce((s, c) => s + c.xp, 0)
}

/** Skill XP: every linked skill receives the full awarded XP. */
export function skillXpMap(completions: Completion[]): Record<string, number> {
  const m: Record<string, number> = {}
  for (const c of completions) for (const id of c.skillIds) m[id] = (m[id] ?? 0) + c.xp
  return m
}

export function playerLevel(completions: Completion[]): LevelInfo {
  return levelFromXp(playerXp(completions))
}

export function skillLevel(completions: Completion[], skillId: string): LevelInfo {
  return levelFromXp(skillXpMap(completions)[skillId] ?? 0)
}

export interface LevelSnapshot {
  player: number
  skills: Record<string, number>
}

export function snapshotLevels(state: Pick<GameState, 'completions' | 'skills'>): LevelSnapshot {
  const xp = skillXpMap(state.completions)
  const skills: Record<string, number> = {}
  for (const id of Object.keys(state.skills)) skills[id] = levelFromXp(xp[id] ?? 0).level
  return { player: playerLevel(state.completions).level, skills }
}
