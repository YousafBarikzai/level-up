import type { GameState } from '../domain/types'

export const SCHEMA_VERSION = 1

export const defaultSettings = {
  weekStartsOn: 1 as const,
  sound: true,
  haptics: true,
  reducedMotion: 'system' as const,
}

export function emptyState(): GameState {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: null,
    skills: {},
    quests: {},
    completions: [],
    seenMilestones: [],
  }
}

type Migration = (s: any) => any
/** Ordered map: key = version the migration upgrades *from*. */
const migrations: Record<number, Migration> = {
  // 1: (s) => ({ ...s, newField: [], schemaVersion: 2 }),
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
  }
}
