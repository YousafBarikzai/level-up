export type Difficulty = 'trivial' | 'easy' | 'medium' | 'hard' | 'epic'
export type Recurrence = 'once' | 'daily' | 'weekly'
export type Tier = 'main' | 'side'

export interface Settings {
  weekStartsOn: 0 | 1
  sound: boolean
  haptics: boolean
  reducedMotion: 'system' | 'on' | 'off'
}

export interface Profile {
  id: string
  name: string
  avatarIcon: string
  avatarColor: string
  createdAt: string
  settings: Settings
}

export interface Skill {
  id: string
  name: string
  icon: string
  color: string
  category: string
  archived: boolean
  createdAt: string
  order: number
}

export interface Quest {
  id: string
  title: string
  notes?: string
  skillIds: string[]
  difficulty: Difficulty
  customXp?: number
  recurrence: Recurrence
  tier: Tier
  dueDate?: string // YYYY-MM-DD local
  archived: boolean
  createdAt: string
}

export interface Completion {
  id: string
  questId: string
  questTitle: string
  skillIds: string[]
  xp: number // total awarded (incl. streak bonus)
  baseXp: number
  completedAt: string // ISO
  date: string // local YYYY-MM-DD
  rec?: Recurrence // snapshot of the quest's recurrence (v2+)
}

export type BossArtKey = 'titan' | 'sloth' | 'guardian' | 'shade' | 'elite'
export type BossObjective =
  | { type: 'completions'; target: number; skillId?: string } // N quest completions (optionally in one skill)
  | { type: 'oneoff'; target: number } // N one-off quests finished
  | { type: 'streak'; target: number } // N-day streak built after the fight starts

export interface Boss {
  id: string
  name: string
  description: string
  art: BossArtKey
  color: string
  objective: BossObjective
  xpReward: number
  startedAt: string // ISO: only progress after this counts
  createdAt: string
  template?: string
  plus?: boolean
}

export interface ChallengeResult {
  id: string
  name: string // who reported it
  completions: number
  target: number
  xp: number
  reportedAt: string
  /** Peer-to-peer results are always self-reported. A future realtime backend would set this to true. */
  verified: false
}

export interface Challenge {
  id: string // shared across participants
  title: string
  skillName: string // human readable, from the creator
  skillId?: string // local skill it maps to (optional)
  target: number // completions required
  days: number
  creator: string
  role: 'host' | 'guest'
  startedAt: string // ISO, local start
  createdAt: string
  results: ChallengeResult[]
  transport: 'code' // future: 'realtime'
}

export interface Cosmetics {
  theme: string
  nova: string
}

export interface GameState {
  schemaVersion: number
  profile: Profile | null
  skills: Record<string, Skill>
  quests: Record<string, Quest>
  completions: Completion[]
  seenMilestones: string[]
  bosses: Record<string, Boss>
  challenges: Record<string, Challenge>
  cosmetics: Cosmetics
  plusDemo: boolean
  seenBadges: string[]
}
