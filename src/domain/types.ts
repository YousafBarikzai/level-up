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
}

export interface GameState {
  schemaVersion: number
  profile: Profile | null
  skills: Record<string, Skill>
  quests: Record<string, Quest>
  completions: Completion[]
  seenMilestones: string[]
}
