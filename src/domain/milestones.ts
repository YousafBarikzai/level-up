import type { GameState } from './types'
import { levelFromXp } from './levels'
import { longestStreak } from './streaks'
import { totalXp, skillXpMap } from './progress'
import { defeatedBossIds } from './bosses'
import { completedCampaignIds } from './campaigns'
import { treeUnlockCount } from './trees'

export interface MilestoneDef {
  id: string
  title: string
  description: string
  icon: string
  /** current / target for progress display */
  measure: (s: GameState) => [number, number]
}

const quests = (n: number): MilestoneDef['measure'] => (s) => [s.completions.length, n]
const streak = (n: number): MilestoneDef['measure'] => (s) => [longestStreak(s.completions, s.restDays), n]
const playerLv = (n: number): MilestoneDef['measure'] => (s) => [levelFromXp(totalXp(s)).level, n]
const bestSkillLv = (n: number): MilestoneDef['measure'] => (s) => {
  const xp = Object.values(skillXpMap(s.completions))
  return [xp.length ? Math.max(...xp.map((x) => levelFromXp(x).level)) : 1, n]
}

export const MILESTONES: MilestoneDef[] = [
  { id: 'first-quest', title: 'First Steps', description: 'Complete your first mission', icon: 'Footprints', measure: quests(1) },
  { id: 'streak-3', title: 'Warming Up', description: '3-day streak', icon: 'Flame', measure: streak(3) },
  { id: 'streak-7', title: 'On Fire', description: '7-day streak', icon: 'Flame', measure: streak(7) },
  { id: 'quests-10', title: 'Getting Going', description: 'Complete 10 missions', icon: 'CheckCheck', measure: quests(10) },
  { id: 'player-5', title: 'Rising Star', description: 'Reach player level 5', icon: 'Star', measure: playerLv(5) },
  { id: 'skill-5', title: 'Specialist', description: 'Reach level 5 in any skill', icon: 'Target', measure: bestSkillLv(5) },
  { id: 'quests-50', title: 'Dedicated', description: 'Complete 50 missions', icon: 'Medal', measure: quests(50) },
  { id: 'streak-30', title: 'Unstoppable', description: '30-day streak', icon: 'Zap', measure: streak(30) },
  { id: 'player-10', title: 'Challenger', description: 'Reach player level 10', icon: 'Crown', measure: playerLv(10) },
  { id: 'quests-100', title: 'Centurion', description: 'Complete 100 missions', icon: 'Trophy', measure: quests(100) },
  { id: 'boss-1', title: 'Giant Slayer', description: 'Defeat your first boss', icon: 'Sword', measure: (s) => [defeatedBossIds(s).length, 1] },
  { id: 'nodes-5', title: 'Deep Roots', description: 'Unlock 5 skill tree nodes', icon: 'Leaf', measure: (s) => [treeUnlockCount(s.trees), 5] },
  { id: 'campaign-1', title: 'Story Complete', description: 'Finish a campaign', icon: 'BookMarked', measure: (s) => [completedCampaignIds(s).length, 1] },
  { id: 'boss-5', title: 'Monster Hunter', description: 'Defeat 5 bosses', icon: 'Shield', measure: (s) => [defeatedBossIds(s).length, 5] },
  { id: 'quests-250', title: 'Relentless', description: 'Complete 250 missions', icon: 'Rocket', measure: quests(250) },
]

export function unlockedMilestones(s: GameState): string[] {
  return MILESTONES.filter((m) => {
    const [cur, target] = m.measure(s)
    return cur >= target
  }).map((m) => m.id)
}
