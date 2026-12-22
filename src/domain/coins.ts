import type { GameState } from './types'
import { defeatedBossIds } from './bosses'
import { completedCampaignIds } from './campaigns'
import { unlockedMilestones } from './milestones'
import { treeUnlockCount } from './trees'

/** Coins are a separate, spendable currency. Spending never touches XP, levels or anything earned. */
export const COINS = { perCompletionCap: 25, milestone: 25, campaign: 100, node: 5, bossShare: 5 }

/** Based on difficulty XP before the streak bonus, so a rest day never lowers what a quest pays. */
export const coinsForXp = (baseXp: number) => Math.min(COINS.perCompletionCap, Math.max(1, Math.round(baseXp / 10)))

export function coinsEarned(s: GameState): number {
  const log = s.completions.reduce((n, c) => n + coinsForXp(c.baseXp), 0)
  const bosses = defeatedBossIds(s).reduce((n, id) => n + Math.round(s.bosses[id].xpReward / COINS.bossShare), 0)
  const claims = Object.values(s.claims).reduce((n, c) => n + c, 0)
  return log + bosses + claims + unlockedMilestones(s).length * COINS.milestone + completedCampaignIds(s).length * COINS.campaign + treeUnlockCount(s.trees) * COINS.node
}
export const coinsSpent = (s: Pick<GameState, 'purchases'>) => s.purchases.reduce((n, p) => n + p.coins, 0)
export const coinBalance = (s: GameState) => Math.max(0, coinsEarned(s) - coinsSpent(s))
