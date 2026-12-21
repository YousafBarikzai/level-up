import type { Boss, BossArtKey, BossObjective, Completion, Quest } from './types'
import { longestStreak } from './streaks'

export interface BossTemplate {
  key: string
  name: string
  description: string
  art: BossArtKey
  color: string
  objective: BossObjective
  needsSkill?: boolean
  xpReward: number
  plus?: boolean
}

export const BOSS_TEMPLATES: BossTemplate[] = [
  { key: 'revision-titan', name: 'Revision Titan', art: 'titan', color: '#6D7CFF',
    description: 'A towering heap of unread notes. Wear it down with five focused study sessions.',
    objective: { type: 'completions', target: 5 }, needsSkill: true, xpReward: 150 },
  { key: 'procrastinator', name: 'The Procrastinator', art: 'sloth', color: '#FF8A4C',
    description: 'Always “later”. Finish five outstanding one-off tasks to catch up with yourself.',
    objective: { type: 'oneoff', target: 5 }, xpReward: 120 },
  { key: 'consistency-guardian', name: 'Consistency Guardian', art: 'guardian', color: '#19D9A2',
    description: 'Guards the gate of habit. Only a seven-day streak will open it.',
    objective: { type: 'streak', target: 7 }, xpReward: 200 },
  { key: 'plateau', name: 'Elite: The Plateau', art: 'elite', color: '#E56BFF', plus: true,
    description: 'An advanced boss: twenty completions to break through the wall every learner hits.',
    objective: { type: 'completions', target: 20 }, xpReward: 600 },
]

export interface BossProgress {
  current: number
  target: number
  remaining: number
  /** 0..1 of health left */
  hp: number
  defeated: boolean
  label: string
}

export function objectiveText(o: BossObjective, skillName?: string): string {
  if (o.type === 'streak') return `Build a ${o.target}-day streak`
  if (o.type === 'oneoff') return `Finish ${o.target} one-off ${o.target === 1 ? 'task' : 'tasks'}`
  return `Complete ${o.target} ${o.target === 1 ? 'quest' : 'quests'}${skillName ? ` in ${skillName}` : ''}`
}

/** Pure: boss health is derived from the completion log, so undo/history always stay consistent. */
export function bossProgress(
  boss: Boss,
  state: { completions: Completion[]; quests: Record<string, Quest> },
): BossProgress {
  const since = state.completions.filter((c) => c.completedAt >= boss.startedAt)
  const o = boss.objective
  let current = 0
  if (o.type === 'completions') {
    current = since.filter((c) => !o.skillId || c.skillIds.includes(o.skillId)).length
  } else if (o.type === 'oneoff') {
    current = since.filter((c) => (c.rec ?? state.quests[c.questId]?.recurrence) === 'once').length
  } else {
    current = longestStreak(since)
  }
  current = Math.min(current, o.target)
  const remaining = o.target - current
  const unit = o.type === 'streak' ? (o.target === 1 ? 'day' : 'days') : o.type === 'oneoff' ? 'tasks' : 'quests'
  return {
    current, target: o.target, remaining, hp: remaining / o.target, defeated: remaining === 0,
    label: `${current}/${o.target} ${unit}`,
  }
}

export function defeatedBossIds(state: { bosses: Record<string, Boss>; completions: Completion[]; quests: Record<string, Quest> }): string[] {
  return Object.values(state.bosses).filter((b) => bossProgress(b, state).defeated).map((b) => b.id)
}

/** Boss rewards are player XP. Derived (never stored) so undo and history stay consistent. */
export function bossBonusXp(state: { bosses: Record<string, Boss>; completions: Completion[]; quests: Record<string, Quest> }): number {
  return Object.values(state.bosses).reduce((s, b) => s + (bossProgress(b, state).defeated ? b.xpReward : 0), 0)
}
