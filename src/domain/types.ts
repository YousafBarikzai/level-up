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
  minutes?: number // suggested duration (v3)
  templateId?: string // library template it came from (v3)
}

export interface Completion {
  id: string
  /** a quest id, or `tpl:<template>` (mission taken straight from the library), or `camp:<campaign>:<step>`, or `sig:<destination>:<n>` */
  questId: string
  questTitle: string
  skillIds: string[]
  xp: number // total awarded (incl. streak bonus)
  baseXp: number
  completedAt: string // ISO
  date: string // local YYYY-MM-DD
  rec?: Recurrence // snapshot of the quest's recurrence (v2+)
}

export type BossArtKey = 'titan' | 'sloth' | 'guardian' | 'shade' | 'elite' | 'hydra' | 'golem' | 'siren' | 'wyrm' | 'moth'
export type BossDifficulty = 'normal' | 'hard' | 'legend'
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
  difficulty?: BossDifficulty // v3
  phases?: number // v3; derived from the target when missing
  weekly?: string // v3: week start of the weekly boss it came from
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
  mode?: 'versus' | 'team' // v3; missing = versus
}

export type CosmeticSlot =
  | 'theme' | 'nova' | 'form' | 'head' | 'face' | 'neck' | 'back' | 'fx' | 'idle'
  | 'bg' | 'frame' | 'plate' | 'emblem' | 'title' | 'xpbar' | 'celebrate'
  | 'paint' | 'finish' | 'engine' | 'wings' | 'shield' | 'cockpit' // v4: how the ship looks

export interface NovaColors { accent: string; accent2: string; body: string }

export type ShipSystem = 'engine' | 'wings' | 'shield' | 'cockpit'
export interface ShipColors { hull: string; trim: string; glow: string }
/** v4: what the ship can do (marks). How it looks lives in `cosmetics`. */
export interface ShipState extends Record<ShipSystem, number> { name: string; colors: ShipColors | null }

/** What is equipped. Item keys per slot; '' = nothing in an optional slot. */
export type Cosmetics = Record<CosmeticSlot, string> & { custom: NovaColors | null }

export interface CampaignStep {
  id: string
  title: string
  detail?: string
  target: number // how many times it must be done
  difficulty: Difficulty
}
/** A quest chain. Progress is derived from completions logged as `camp:<id>:<step>`. */
export interface Campaign {
  id: string
  title: string
  description: string
  icon: string
  color: string
  skillId?: string
  steps: CampaignStep[]
  template?: string
  createdAt: string
}

export type NodeGoal = { type: 'sessions'; n: number } | { type: 'level'; n: number } | { type: 'check' }
export interface TreeNode {
  id: string
  title: string
  detail?: string
  icon: string
  x: number // column 0..4
  y: number // row
  parents: string[]
  goal: NodeGoal
}
export interface SkillTree {
  name: string
  template?: string
  nodes: TreeNode[]
  /** node id -> when the player claimed it */
  unlocked: Record<string, string>
}

export interface Mission { id: string; kind: 'quest' | 'template'; ref: string }
export interface MissionDay { date: string; items: Mission[]; skipped: string[] }
export type Workload = 'light' | 'steady' | 'full'
export interface Prefs { workload: Workload; interests: string[] }
export interface Goals { dailyQuests: number; weeklyDays: number; weeklyXp: number }
export interface Purchase { item: string; coins: number; at: string }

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
  // ---- v3: Odyssey ----
  campaigns: Record<string, Campaign>
  trees: Record<string, SkillTree> // by skill id
  missions: MissionDay | null
  /** mission rewards already paid, key -> coins */
  claims: Record<string, number>
  purchases: Purchase[]
  /** items owned for good once earned or bought (`slot:key`) */
  unlocked: string[]
  /** owned items the player has not looked at yet */
  fresh: string[]
  /** rest days bridge a streak: they never break it and never count towards it */
  restDays: string[]
  prefs: Prefs
  goals: Goals
  mapAt: string
  /** one-time hints still waiting to be read */
  notes: string[]
  // ---- v4: the ship and the galaxy ----
  ship: ShipState
  /** destinations the player has travelled to. Never shrinks. */
  discovered: string[]
}
