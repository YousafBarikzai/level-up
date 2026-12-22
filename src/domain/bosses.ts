import type { Boss, BossArtKey, BossDifficulty, BossObjective, Completion, Quest } from './types'
import { longestStreak } from './streaks'
import { parseLocalDate } from './dates'

export interface BossTemplate {
  key: string
  name: string
  description: string
  art: BossArtKey
  color: string
  objective: BossObjective
  needsSkill?: boolean
  xpReward: number
  attack: string
  plus?: boolean
}

export const BOSS_TEMPLATES: BossTemplate[] = [
  { key: 'revision-titan', name: 'Revision Titan', art: 'titan', color: '#6D7CFF', attack: 'Paper avalanche',
    description: 'A towering heap of unread notes. Wear it down with five focused study sessions.',
    objective: { type: 'completions', target: 5 }, needsSkill: true, xpReward: 150 },
  { key: 'procrastinator', name: 'The Procrastinator', art: 'sloth', color: '#FF8A4C', attack: 'Five more minutes',
    description: 'Always “later”. Finish five outstanding one-off tasks to catch up with yourself.',
    objective: { type: 'oneoff', target: 5 }, xpReward: 120 },
  { key: 'consistency-guardian', name: 'Consistency Guardian', art: 'guardian', color: '#19D9A2', attack: 'Shield of excuses',
    description: 'Guards the gate of habit. Only a seven-day streak will open it.',
    objective: { type: 'streak', target: 7 }, xpReward: 200 },
  { key: 'distraction-hydra', name: 'Distraction Hydra', art: 'hydra', color: '#22CDC0', attack: 'Three pings at once',
    description: 'Silence one head and two more buzz. Twelve missions done in full will quiet all three.',
    objective: { type: 'completions', target: 12 }, xpReward: 320 },
  { key: 'comfort-golem', name: 'Comfort Golem', art: 'golem', color: '#F5B83D', attack: 'Warm blanket slam',
    description: 'Soft, heavy and very persuasive. It crumbles when you train the skill you have been avoiding.',
    objective: { type: 'completions', target: 8 }, needsSkill: true, xpReward: 240 },
  { key: 'scroll-siren', name: 'Scroll Siren', art: 'siren', color: '#FF6B8A', attack: 'Endless feed',
    description: 'She sings one more video. Break the song with eight one-off tasks finished.',
    objective: { type: 'oneoff', target: 8 }, xpReward: 260 },
  { key: 'midnight-moth', name: 'Midnight Moth', art: 'moth', color: '#A996FF', attack: 'Blue-light dust',
    description: 'It feeds on late nights. Ten active days in your streak bring the morning back.',
    objective: { type: 'streak', target: 10 }, xpReward: 300 },
  { key: 'chaos-wyrm', name: 'Chaos Wyrm', art: 'wyrm', color: '#FF8A4C', attack: 'Whirlwind of everything',
    description: 'A storm of half-finished plans. Twenty missions, in any skill, will ground it.',
    objective: { type: 'completions', target: 20 }, xpReward: 500 },
  { key: 'plateau', name: 'Elite: The Plateau', art: 'elite', color: '#E56BFF', plus: true, attack: 'Wall of sameness',
    description: 'An advanced boss: twenty completions to break through the wall every learner hits.',
    objective: { type: 'completions', target: 20 }, xpReward: 600 },
]
export const attackName = (b: Pick<Boss, 'template'>) => BOSS_TEMPLATES.find((t) => t.key === b.template)?.attack ?? 'Wave of doubt'

export const DIFFICULTY_BOSS: Record<BossDifficulty, { label: string; target: number; xp: number; phases: number }> = {
  normal: { label: 'Normal', target: 1, xp: 1, phases: 2 },
  hard: { label: 'Hard', target: 1.6, xp: 1.8, phases: 3 },
  legend: { label: 'Legend', target: 2.4, xp: 3, phases: 4 },
}
/** Scale a template to a difficulty: more real-world work, more phases, a bigger reward. */
export function scaleBoss(t: BossTemplate, d: BossDifficulty): { objective: BossObjective; xpReward: number; phases: number } {
  const k = DIFFICULTY_BOSS[d]
  return { objective: { ...t.objective, target: Math.round(t.objective.target * k.target) }, xpReward: Math.round((t.xpReward * k.xp) / 10) * 10, phases: k.phases }
}

/** One boss per week, the same for everyone in that week. It never expires once accepted. */
export function weeklyBossTemplate(week: string): BossTemplate {
  const pool = BOSS_TEMPLATES.filter((t) => !t.plus && t.objective.type !== 'streak')
  return pool[Math.floor(parseLocalDate(week).getTime() / 604_800_000 + 0.5) % pool.length]
}

export function phaseCount(b: Pick<Boss, 'phases' | 'objective'>): number {
  const n = b.phases ?? (b.objective.target >= 15 ? 3 : b.objective.target >= 4 ? 2 : 1)
  return Math.max(1, Math.min(n, b.objective.target))
}
export const PHASE_NAMES = ['Awakened', 'Enraged', 'Unbound', 'Last stand']

export interface BossProgress {
  current: number
  target: number
  remaining: number
  /** 0..1 of health left */
  hp: number
  defeated: boolean
  label: string
  phase: number // 1-based
  phases: number
}

export function objectiveText(o: BossObjective, skillName?: string): string {
  if (o.type === 'streak') return `Build a ${o.target}-day streak`
  if (o.type === 'oneoff') return `Finish ${o.target} one-off ${o.target === 1 ? 'task' : 'tasks'}`
  return `Complete ${o.target} ${o.target === 1 ? 'mission' : 'missions'}${skillName ? ` in ${skillName}` : ''}`
}

/** Pure: boss health is derived from the completion log, so undo/history always stay consistent. */
export function bossProgress(
  boss: Boss,
  state: { completions: Completion[]; quests: Record<string, Quest>; restDays?: string[] },
): BossProgress {
  const since = state.completions.filter((c) => c.completedAt >= boss.startedAt)
  const o = boss.objective
  let current = 0
  if (o.type === 'completions') {
    current = since.filter((c) => !o.skillId || c.skillIds.includes(o.skillId)).length
  } else if (o.type === 'oneoff') {
    current = since.filter((c) => (c.rec ?? state.quests[c.questId]?.recurrence) === 'once').length
  } else {
    current = longestStreak(since, state.restDays)
  }
  current = Math.min(current, o.target)
  const remaining = o.target - current
  const unit = o.type === 'streak' ? (o.target === 1 ? 'day' : 'days') : o.type === 'oneoff' ? 'tasks' : 'missions'
  return {
    current, target: o.target, remaining, hp: remaining / o.target, defeated: remaining === 0,
    label: `${current}/${o.target} ${unit}`,
    phases: phaseCount(boss), phase: Math.min(phaseCount(boss), Math.floor((current / o.target) * phaseCount(boss)) + 1),
  }
}

export function defeatedBossIds(state: { bosses: Record<string, Boss>; completions: Completion[]; quests: Record<string, Quest>; restDays?: string[] }): string[] {
  return Object.values(state.bosses).filter((b) => bossProgress(b, state).defeated).map((b) => b.id)
}

/** Boss rewards are player XP. Derived (never stored) so undo and history stay consistent. */
export function bossBonusXp(state: { bosses: Record<string, Boss>; completions: Completion[]; quests: Record<string, Quest>; restDays?: string[] }): number {
  return Object.values(state.bosses).reduce((s, b) => s + (bossProgress(b, state).defeated ? b.xpReward : 0), 0)
}

/** Completions that damaged this boss, newest first (the battle log). */
export function bossHits(boss: Boss, state: { completions: Completion[]; quests: Record<string, Quest> }): Completion[] {
  const o = boss.objective
  return state.completions
    .filter((c) => c.completedAt >= boss.startedAt)
    .filter((c) => (o.type === 'completions' ? !o.skillId || c.skillIds.includes(o.skillId) : o.type === 'oneoff' ? (c.rec ?? state.quests[c.questId]?.recurrence) === 'once' : true))
    .reverse()
}
