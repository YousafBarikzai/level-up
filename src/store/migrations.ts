import type { GameState, SkillTree } from '../domain/types'
import { levelFromXp } from '../domain/levels'
import { skillXpMap } from '../domain/progress'
import { SKILL_MILESTONES, badgeId } from '../domain/skillpath'
import { DEFAULT_LOADOUT, earnedItemIds, itemById } from '../domain/items'
import { defaultTree } from '../domain/trees'

export const SCHEMA_VERSION = 3

export const defaultSettings = {
  weekStartsOn: 1 as const,
  sound: true,
  haptics: true,
  reducedMotion: 'system' as const,
}
export const defaultCosmetics: GameState['cosmetics'] = { ...DEFAULT_LOADOUT, custom: null }
export const defaultPrefs: GameState['prefs'] = { workload: 'steady', interests: [] }
export const defaultGoals: GameState['goals'] = { dailyQuests: 3, weeklyDays: 4, weeklyXp: 300 }

/** The v3 slices, empty. Shared by a new game, the migration and the showcase. */
export const odysseyDefaults = () => ({
  campaigns: {} as GameState['campaigns'],
  trees: {} as GameState['trees'],
  missions: null as GameState['missions'],
  claims: {} as GameState['claims'],
  purchases: [] as GameState['purchases'],
  unlocked: [] as string[],
  fresh: [] as string[],
  restDays: [] as string[],
  prefs: { ...defaultPrefs, interests: [] as string[] },
  goals: { ...defaultGoals },
  mapAt: 'camp',
  notes: [] as string[],
})

export function emptyState(): GameState {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: null,
    skills: {},
    quests: {},
    completions: [],
    seenMilestones: [],
    bosses: {},
    challenges: {},
    cosmetics: { ...defaultCosmetics },
    plusDemo: false,
    seenBadges: [],
    ...odysseyDefaults(),
  }
}

type Migration = (s: any) => any
/** Ordered map: key = version the migration upgrades *from*. */
const migrations: Record<number, Migration> = {
  // v1 -> v2: bosses, challenges, cosmetics, Plus preview. Badges already earned are marked as seen
  // so existing players are not flooded with unlock animations for progress they already made.
  1: (s) => {
    const xp = skillXpMap(Array.isArray(s.completions) ? s.completions : [])
    const seenBadges: string[] = []
    for (const id of Object.keys(s.skills ?? {})) {
      const lvl = levelFromXp(xp[id] ?? 0).level
      for (const m of SKILL_MILESTONES) if (lvl >= m.level) seenBadges.push(badgeId(id, m.level))
    }
    return { ...s, schemaVersion: 2, bosses: {}, challenges: {}, cosmetics: { theme: 'aurora', nova: 'aurora' }, plusDemo: false, seenBadges }
  },
  // v2 -> v3 (Odyssey): only adds. Every skill gets a starter tree; items the player already deserves are
  // owned at once and wait in the inventory instead of playing dozens of unlock animations.
  2: (s) => {
    const trees: Record<string, SkillTree> = {}
    for (const k of Object.values((s.skills ?? {}) as GameState['skills'])) trees[k.id] = defaultTree(k)
    const next = {
      ...s, ...odysseyDefaults(), schemaVersion: 3, trees, notes: s.profile ? ['welcome-v3'] : [],
      cosmetics: { ...defaultCosmetics, ...(s.cosmetics ?? {}) },
    }
    const earned = earnedItemIds({
      ...next, bosses: next.bosses ?? {}, quests: next.quests ?? {}, skills: next.skills ?? {}, completions: Array.isArray(next.completions) ? next.completions : [],
    })
    const worn = [`theme:${next.cosmetics.theme}`, `nova:${next.cosmetics.nova}`].filter((id) => { const i = itemById.get(id); return i && i.unlock.kind !== 'plus' })
    next.unlocked = [...new Set([...earned, ...worn])]
    next.fresh = earned.filter((id) => itemById.get(id)?.unlock.kind !== 'free')
    return next
  },
}

const obj = <T,>(v: unknown, d: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : d)
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : [])

/** Validate + upgrade arbitrary stored/imported data. Throws on unusable input. */
export function migrate(input: any): GameState {
  if (!input || typeof input !== 'object') throw new Error('Invalid data')
  let s = input
  let v = typeof s.schemaVersion === 'number' ? s.schemaVersion : 1
  if (v > SCHEMA_VERSION) throw new Error('Backup is from a newer version of Level Up')
  if (!s.skills || typeof s.skills !== 'object' || !s.quests || typeof s.quests !== 'object' || !Array.isArray(s.completions)) {
    throw new Error('Invalid backup file')
  }
  while (v < SCHEMA_VERSION) {
    const m = migrations[v]
    if (!m) throw new Error(`No migration from v${v}`)
    s = m(s)
    v = s.schemaVersion
  }
  const d = odysseyDefaults()
  const profile = s.profile
    ? { ...s.profile, settings: { ...defaultSettings, ...(s.profile.settings ?? {}) } }
    : null
  return {
    schemaVersion: SCHEMA_VERSION,
    profile,
    skills: s.skills,
    quests: s.quests,
    completions: s.completions,
    seenMilestones: arr(s.seenMilestones),
    bosses: obj(s.bosses, {}),
    challenges: obj(s.challenges, {}),
    cosmetics: { ...defaultCosmetics, ...obj(s.cosmetics, {}) },
    plusDemo: !!s.plusDemo,
    seenBadges: arr(s.seenBadges),
    campaigns: obj(s.campaigns, d.campaigns),
    trees: obj(s.trees, d.trees),
    missions: s.missions && Array.isArray(s.missions.items) ? { skipped: [], ...s.missions } : null,
    claims: obj(s.claims, d.claims),
    purchases: arr(s.purchases),
    unlocked: arr(s.unlocked),
    fresh: arr(s.fresh),
    restDays: arr(s.restDays),
    prefs: { ...d.prefs, ...obj(s.prefs, {}) },
    goals: { ...d.goals, ...obj(s.goals, {}) },
    mapAt: typeof s.mapAt === 'string' ? s.mapAt : d.mapAt,
    notes: arr(s.notes),
  }
}
