import type { GameState } from './types'
import { coinBalance } from './coins'
import { xpToReach, levelFromXp } from './levels'
import { totalXp } from './progress'
import { MARK, nextShipClass, systemByKey } from './ship'
import { regionViews, type RegionView } from './map'
import { CATEGORIES, skillForCategory, type CategoryKey } from './library'

/** A typical medium mission, streaks and board rewards aside. Used only for friendly estimates. */
const XP_PER_MISSION = 50
const COINS_PER_MISSION = 9

export interface Need { label: string; have: number; want: number; done: boolean; unit: 'xp' | 'coins' | 'charts' | 'steps' }
export type ObjectiveKind = 'jump' | 'upgrade' | 'reach' | 'chart' | 'done'
export interface Objective {
  kind: ObjectiveKind
  title: string
  why: string
  target?: RegionView
  needs: Need[]
  /** 0..1 */
  pct: number
  /** rough number of missions left, or 0 when it can be done right now */
  missionsAway: number
  /** library categories that move this forward (empty = any mission does) */
  cats: CategoryKey[]
}

/** Missing coins count everything needed for a chain of marks, not only the next one. */
export function coinsForRange(s: GameState, range: number): number {
  return systemByKey.engine.cost.slice(s.ship.engine, range).reduce((n, c) => n + c, 0)
}

/** The one thing to aim for right now. Always derived, so it can never go stale. */
export function currentObjective(s: GameState): Objective {
  const views = regionViews(s)
  const xp = totalXp(s), level = levelFromXp(xp).level, coins = coinBalance(s)
  const ready = views.find((v) => v.ready)
  if (ready) {
    return { kind: 'jump', target: ready, title: ready.hidden ? 'An unknown signal is in range' : `${ready.region.name} is in range`, why: 'Your ship can make this jump now.', needs: [], pct: 1, missionsAway: 0, cats: [] }
  }
  // the next destination is the closest one, not simply the next in the list
  const ahead = views.filter((v) => !v.open).map((v) => {
    const needXp = Math.max(0, xpToReach(v.region.level) - xp), needCoins = Math.max(0, coinsForRange(s, v.region.range) - coins)
    const charts = v.reqs.find((r) => r.kind === 'charts')
    const missing = charts ? charts.target - charts.current : 0
    return { v, needXp, needCoins, missing, away: Math.max(Math.ceil(needXp / XP_PER_MISSION), Math.ceil(needCoins / COINS_PER_MISSION)) + missing * 40 }
  }).sort((a, b) => a.away - b.away || a.v.region.level - b.v.region.level)[0]
  if (ahead) {
    const { v, needXp, needCoins } = ahead
    const r = v.region, cost = coinsForRange(s, r.range)
    if (cost > 0 && !needCoins && level >= r.level) {
      return { kind: 'upgrade', target: v, title: `Fit engine Mark ${MARK[r.range]}`, why: `It puts ${v.hidden ? 'an unknown signal' : r.name} in range.`, needs: [], pct: 1, missionsAway: 0, cats: [] }
    }
    const needs: Need[] = [{ label: `Level ${r.level}`, have: Math.min(xp, xpToReach(r.level)), want: xpToReach(r.level), done: level >= r.level, unit: 'xp' }]
    needs.push({ label: `Engine Mark ${MARK[r.range]}`, have: cost ? Math.min(coins, cost) : 1, want: cost || 1, done: cost === 0, unit: 'coins' })
    const charts = v.reqs.find((q) => q.kind === 'charts')
    if (charts) needs.push({ label: `${charts.target} worlds charted`, have: charts.current, want: charts.target, done: charts.done, unit: 'charts' })
    return {
      kind: 'reach', target: v, title: v.hidden ? 'Trace the unknown signal' : `Reach ${r.name}`, why: v.hidden ? 'Something out there is not on any chart.' : `${r.stage}. ${r.line}`, needs,
      pct: needs.reduce((n, q) => n + (q.want ? q.have / q.want : 1), 0) / needs.length,
      missionsAway: Math.max(1, Math.ceil(needXp / XP_PER_MISSION), Math.ceil(needCoins / COINS_PER_MISSION)), cats: [],
    }
  }
  const rest = views.filter((v) => !v.charted).sort((a, b) => b.pct - a.pct)[0]
  if (rest) {
    return { kind: 'chart', target: rest, title: `Chart ${rest.region.name}`, why: 'Finish its tasks to put it on your map for good.', needs: rest.tasks.map((t) => ({ label: t.label, have: t.current, want: t.target, done: t.done, unit: 'steps' as const })), pct: rest.pct, missionsAway: 1, cats: rest.region.cats }
  }
  return { kind: 'done', title: 'The whole galaxy is charted', why: 'Everything from here is for the joy of it.', needs: [], pct: 1, missionsAway: 0, cats: [] }
}

export interface NextUp { icon: string; title: string; detail: string; pct: number; to: string }
/** The nearest rewards, nearest first. */
export function nextUnlocks(s: GameState): NextUp[] {
  const xp = totalXp(s), info = levelFromXp(xp), coins = coinBalance(s)
  const out: NextUp[] = []
  const cls = nextShipClass(info.level)
  if (cls) out.push({ icon: 'Rocket', title: `${cls.name}-class ship`, detail: `Level ${cls.from}`, pct: xp / xpToReach(cls.from), to: '/hangar' })
  for (const k of ['shield', 'wings', 'cockpit'] as const) {
    const cost = systemByKey[k].cost[s.ship[k]]
    if (cost) out.push({ icon: systemByKey[k].icon, title: `${systemByKey[k].name} Mark ${MARK[s.ship[k] + 1]}`, detail: coins >= cost ? 'You can afford it' : `${cost - coins} more coins`, pct: Math.min(1, coins / cost), to: '/hangar' })
  }
  return out.sort((a, b) => b.pct - a.pct)
}

/** Categories to suggest: the player's own skills first, then whatever the objective needs. */
export function helpfulCategories(s: GameState, o: Objective): CategoryKey[] {
  const skills = Object.values(s.skills).filter((k) => !k.archived)
  const mine = CATEGORIES.filter((c) => skillForCategory(c.key, skills)).map((c) => c.key)
  const rest = CATEGORIES.map((c) => c.key).filter((k) => !mine.includes(k))
  return [...new Set([...o.cats, ...mine, ...rest])]
}
