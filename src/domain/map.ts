import type { Completion, GameState } from './types'
import { categoryFor, templateById, type CategoryKey } from './library'
import { levelFromXp } from './levels'
import { totalXp } from './progress'
import { longestStreak } from './streaks'
import { defeatedBossIds } from './bosses'
import { completedCampaignIds } from './campaigns'
import { treeUnlockCount } from './trees'

export interface RegionTask { label: string; measure: (s: GameState) => [number, number] }
export interface Region {
  key: string
  name: string
  stage: string // the stage of personal development it stands for
  line: string
  level: number // player level that opens it
  x: number // 0..100 across the world
  hue: string
  cats: CategoryKey[]
  boss: string // boss template that lives here
  campaign: string
  tasks: RegionTask[]
}

/** Which library category a past completion belongs to. */
export function completionCategory(c: Completion, s: Pick<GameState, 'skills'>): CategoryKey | undefined {
  if (c.questId.startsWith('tpl:')) return templateById.get(c.questId.slice(4))?.cat
  for (const id of c.skillIds) { const cat = s.skills[id] && categoryFor(s.skills[id].name); if (cat) return cat }
  return categoryFor(c.questTitle)
}

const done = (n: number): RegionTask => ({ label: `Complete ${n} quests`, measure: (s) => [s.completions.length, n] })
const inCats = (label: string, cats: CategoryKey[], n: number): RegionTask => ({
  label, measure: (s) => [s.completions.filter((c) => { const k = completionCategory(c, s); return !!k && cats.includes(k) }).length, n] })
const streak = (n: number): RegionTask => ({ label: `Reach a ${n}-day streak`, measure: (s) => [longestStreak(s.completions, s.restDays), n] })
const bosses = (n: number): RegionTask => ({ label: n === 1 ? 'Defeat a boss' : `Defeat ${n} bosses`, measure: (s) => [defeatedBossIds(s).length, n] })
const nodes = (n: number): RegionTask => ({ label: n === 1 ? 'Unlock a skill tree node' : `Unlock ${n} skill tree nodes`, measure: (s) => [treeUnlockCount(s.trees), n] })
const camps = (n: number): RegionTask => ({ label: n === 1 ? 'Finish a campaign' : `Finish ${n} campaigns`, measure: (s) => [completedCampaignIds(s).length, n] })

export const REGIONS: Region[] = [
  { key: 'camp', name: 'Lantern Camp', stage: 'Beginning', line: 'Every road starts with a small light.', level: 1, x: 50, hue: '#F5B83D', cats: ['organise', 'cooking'], boss: 'procrastinator', campaign: 'home-cook',
    tasks: [{ label: 'Choose 3 skills', measure: (s) => [Object.values(s.skills).filter((k) => !k.archived).length, 3] }, done(3), nodes(1)] },
  { key: 'woods', name: 'Whisperwood', stage: 'Curiosity', line: 'Quiet trees, loud ideas.', level: 3, x: 24, hue: '#19D9A2', cats: ['reading', 'creative'], boss: 'scroll-siren', campaign: 'surah',
    tasks: [done(12), streak(3), nodes(4)] },
  { key: 'scholars', name: "Scholar's Reach", stage: 'Focus', line: 'The higher the shelf, the better the view.', level: 5, x: 70, hue: '#6D7CFF', cats: ['study', 'languages'], boss: 'revision-titan', campaign: 'gcse-9',
    tasks: [inCats('Log 10 learning sessions', ['study', 'languages', 'coding', 'quran', 'reading'], 10), bosses(1), nodes(7)] },
  { key: 'ridge', name: 'Iron Ridge', stage: 'Strength', line: 'The mountain does not care. Climb anyway.', level: 8, x: 30, hue: '#FF8A4C', cats: ['fitness', 'football'], boss: 'comfort-golem', campaign: 'first-5k',
    tasks: [inCats('Log 12 training sessions', ['fitness', 'football'], 12), streak(7), done(40)] },
  { key: 'harbour', name: 'Voice Harbour', stage: 'Courage', line: 'Ships are not built to stay here.', level: 12, x: 76, hue: '#22CDC0', cats: ['confidence', 'business'], boss: 'distraction-hydra', campaign: 'confidence',
    tasks: [inCats('Do 6 brave things', ['confidence', 'business'], 6), camps(1), bosses(2)] },
  { key: 'city', name: 'Clockwork City', stage: 'Craft', line: 'Everything here was made by someone who kept going.', level: 16, x: 36, hue: '#E56BFF', cats: ['coding', 'creative'], boss: 'chaos-wyrm', campaign: 'new-language',
    tasks: [done(100), nodes(16), bosses(4)] },
  { key: 'still', name: 'Stillwater', stage: 'Balance', line: 'Rest is a skill too.', level: 22, x: 68, hue: '#4CB4FF', cats: ['quran', 'reading', 'organise'], boss: 'midnight-moth', campaign: 'surah',
    tasks: [{ label: 'Take a rest day', measure: (s) => [s.restDays.length, 1] }, streak(21), inCats('Log 20 quiet sessions', ['quran', 'reading', 'organise'], 20)] },
  { key: 'summit', name: 'Dawn Summit', stage: 'Mastery', line: 'From here you can see where you started.', level: 30, x: 50, hue: '#F5C451', cats: ['quran', 'study', 'fitness', 'confidence'], boss: 'consistency-guardian', campaign: 'small-launch',
    tasks: [camps(3), bosses(8), done(300)] },
]

export interface RegionView { region: Region; open: boolean; tasks: { label: string; current: number; target: number; done: boolean }[]; charted: boolean; pct: number }

export function regionViews(s: GameState): RegionView[] {
  const level = levelFromXp(totalXp(s)).level
  return REGIONS.map((region) => {
    const open = level >= region.level
    const tasks = region.tasks.map((t) => { const [c, target] = t.measure(s); return { label: t.label, current: Math.min(c, target), target, done: c >= target } })
    return { region, open, tasks, charted: open && tasks.every((t) => t.done), pct: tasks.reduce((n, t) => n + t.current / t.target, 0) / tasks.length }
  })
}
export const chartedRegions = (s: GameState) => regionViews(s).filter((r) => r.charted).map((r) => r.region.key)
