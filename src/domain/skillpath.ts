import type { Skill } from './types'

export const MASTERY = [
  { from: 1, name: 'Novice' },
  { from: 5, name: 'Initiate' },
  { from: 10, name: 'Adept' },
  { from: 15, name: 'Expert' },
  { from: 25, name: 'Master' },
  { from: 50, name: 'Grandmaster' },
]

export function masteryFor(level: number) {
  let idx = 0
  MASTERY.forEach((m, i) => { if (level >= m.from) idx = i })
  const next = MASTERY[idx + 1]
  return { index: idx, name: MASTERY[idx].name, next: next?.name, nextAt: next?.from, tiers: MASTERY.length }
}

export interface SkillMilestone { level: number; title: string; reward: string }
export const SKILL_MILESTONES: SkillMilestone[] = [
  { level: 5, title: 'Initiate', reward: 'Skill badge' },
  { level: 10, title: 'Adept', reward: 'Badge + gold emblem ring' },
  { level: 15, title: 'Expert', reward: 'Badge + journey title' },
  { level: 25, title: 'Master', reward: 'Badge + master emblem' },
  { level: 50, title: 'Grandmaster', reward: 'Badge + legendary status' },
]

export const badgeId = (skillId: string, level: number) => `skill:${skillId}:${level}`

const JOURNEYS: [RegExp, string][] = [
  [/quran|hifz|tajwid/i, 'Path of the Hafiz'],
  [/arabic|language|spanish|french|german/i, 'The Tongue Weaver'],
  [/football|soccer|sport|run|swim/i, 'Road to the Pitch'],
  [/calisthen|gym|fitness|workout|lift/i, 'Iron Discipline'],
  [/cook|chef|bak/i, 'Trial of the Kitchen'],
  [/confiden|speak|public/i, 'Voice of Courage'],
  [/revision|study|exam|academic|math|science/i, 'Scholar’s Ascent'],
  [/habit|routine/i, 'The Daily Forge'],
  [/music|guitar|piano/i, 'Song of the Craft'],
  [/code|program|dev/i, 'Architect’s Trial'],
]
export function journeyName(skill: Pick<Skill, 'name'>): string {
  return JOURNEYS.find(([re]) => re.test(skill.name))?.[1] ?? `The ${skill.name} Journey`
}
