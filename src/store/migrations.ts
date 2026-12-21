import type { GameState } from '../domain/types'
import { levelFromXp } from '../domain/levels'
import { skillXpMap } from '../domain/progress'
import { SKILL_MILESTONES, badgeId } from '../domain/skillpath'

export const SCHEMA_VERSION = 2

export const defaultSettings = {
  weekStartsOn: 1 as const,
  sound: true,
  haptics: true,
  reducedMotion: 'system' as const,
}

export const defaultCosmetics = { theme: 'aurora', nova: 'aurora' }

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
    return { ...s, schemaVersion: 2, bosses: {}, challenges: {}, cosmetics: { ...defaultCosmetics }, plusDemo: false, seenBadges }
  },
}

/** Validate + upgrade arbitrary stored/imported data. Throws on unusable input. */
export function migrate(input: any): GameState {
  if (!input || typeof input !== 'object') throw new Error('Invalid data')
  let s = input
  let v = typeof s.schemaVersion === 'number' ? s.schemaVersion : 1
  if (v > SCHEMA_VERSION) throw new Error('Backup is from a newer version of Level Up')
  while (v < SCHEMA_VERSION) {
    const m = migrations[v]
    if (!m) throw new Error(`No migration from v${v}`)
    s = m(s)
    v = s.schemaVersion
  }
  if (!s.skills || typeof s.skills !== 'object' || !s.quests || typeof s.quests !== 'object' || !Array.isArray(s.completions)) {
    throw new Error('Invalid backup file')
  }
  const profile = s.profile
    ? { ...s.profile, settings: { ...defaultSettings, ...(s.profile.settings ?? {}) } }
    : null
  return {
    schemaVersion: SCHEMA_VERSION,
    profile,
    skills: s.skills,
    quests: s.quests,
    completions: s.completions,
    seenMilestones: Array.isArray(s.seenMilestones) ? s.seenMilestones : [],
    bosses: s.bosses && typeof s.bosses === 'object' ? s.bosses : {},
    challenges: s.challenges && typeof s.challenges === 'object' ? s.challenges : {},
    cosmetics: { ...defaultCosmetics, ...(s.cosmetics ?? {}) },
    plusDemo: !!s.plusDemo,
    seenBadges: Array.isArray(s.seenBadges) ? s.seenBadges : [],
  }
}
