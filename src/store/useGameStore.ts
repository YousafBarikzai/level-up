import { create } from 'zustand'
import type { Completion, Difficulty, GameState, Profile, Quest, Recurrence, Settings, Skill, Tier } from '../domain/types'
import { baseXp, awardedXp } from '../domain/xp'
import { questStatus } from '../domain/quests'
import { streakIfCompletedToday } from '../domain/streaks'
import { toLocalDate } from '../domain/dates'
import { snapshotLevels } from '../domain/progress'
import { unlockedMilestones } from '../domain/milestones'
import { localStorageAdapter } from '../storage/localStorageAdapter'
import { defaultSettings, emptyState, migrate } from './migrations'

const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36))

export interface SkillInput { name: string; icon: string; color: string; category?: string }
export interface QuestInput {
  title: string
  notes?: string
  skillIds: string[]
  difficulty: Difficulty
  customXp?: number
  recurrence: Recurrence
  tier: Tier
  dueDate?: string
}

export interface LevelUp { kind: 'player' | 'skill'; skillId?: string; from: number; to: number }
export interface CompleteResult {
  completion: Completion
  levelUps: LevelUp[]
  newMilestones: string[]
  streak: number
}

interface Actions {
  createProfile(name: string, avatarIcon: string, avatarColor: string): void
  updateProfile(p: Partial<Pick<Profile, 'name' | 'avatarIcon' | 'avatarColor'>>): void
  updateSettings(s: Partial<Settings>): void
  addSkill(i: SkillInput): string
  updateSkill(id: string, i: Partial<SkillInput>): void
  setSkillArchived(id: string, archived: boolean): void
  deleteSkill(id: string): void
  addQuest(i: QuestInput): string
  updateQuest(id: string, i: Partial<QuestInput>): void
  deleteQuest(id: string): void
  completeQuest(id: string): CompleteResult | null
  undoCompletion(completionId: string): void
  exportJson(): string
  importJson(json: string): void
  resetAll(): void
}

export type GameStore = GameState & Actions & { hydrated: boolean }

const initial = localStorageAdapter.load() ?? emptyState()

export const useGameStore = create<GameStore>((set, get) => ({
  ...initial,
  hydrated: true,

  createProfile(name, avatarIcon, avatarColor) {
    set({
      profile: {
        id: uid(), name: name.trim() || 'Player', avatarIcon, avatarColor,
        createdAt: new Date().toISOString(), settings: { ...defaultSettings },
      },
    })
  },
  updateProfile(p) {
    const cur = get().profile
    if (!cur) return
    set({ profile: { ...cur, ...p, name: (p.name ?? cur.name).trim() || cur.name } })
  },
  updateSettings(s) {
    const cur = get().profile
    if (!cur) return
    set({ profile: { ...cur, settings: { ...cur.settings, ...s } } })
  },

  addSkill(i) {
    const id = uid()
    const order = Object.values(get().skills).length
    const skill: Skill = {
      id, name: i.name.trim(), icon: i.icon, color: i.color, category: i.category ?? 'Custom',
      archived: false, createdAt: new Date().toISOString(), order,
    }
    set({ skills: { ...get().skills, [id]: skill } })
    return id
  },
  updateSkill(id, i) {
    const s = get().skills[id]
    if (!s) return
    set({ skills: { ...get().skills, [id]: { ...s, ...i, name: (i.name ?? s.name).trim() || s.name } } })
  },
  setSkillArchived(id, archived) {
    const s = get().skills[id]
    if (!s) return
    set({ skills: { ...get().skills, [id]: { ...s, archived } } })
  },
  deleteSkill(id) {
    const { [id]: _removed, ...rest } = get().skills
    // unlink from quests; history keeps its snapshot
    const quests: Record<string, Quest> = {}
    for (const q of Object.values(get().quests)) {
      quests[q.id] = q.skillIds.includes(id) ? { ...q, skillIds: q.skillIds.filter((x) => x !== id) } : q
    }
    set({ skills: rest, quests })
  },

  addQuest(i) {
    const id = uid()
    const q: Quest = {
      id, title: i.title.trim(), notes: i.notes?.trim() || undefined, skillIds: i.skillIds,
      difficulty: i.difficulty, customXp: i.customXp, recurrence: i.recurrence, tier: i.tier,
      dueDate: i.dueDate || undefined, archived: false, createdAt: new Date().toISOString(),
    }
    set({ quests: { ...get().quests, [id]: q } })
    return id
  },
  updateQuest(id, i) {
    const q = get().quests[id]
    if (!q) return
    const next = { ...q, ...i }
    next.title = next.title.trim() || q.title
    next.notes = next.notes?.trim() || undefined
    next.dueDate = next.dueDate || undefined
    set({ quests: { ...get().quests, [id]: next } })
  },
  deleteQuest(id) {
    const { [id]: _removed, ...rest } = get().quests
    set({ quests: rest })
  },

  completeQuest(id) {
    const s = get()
    const quest = s.quests[id]
    if (!quest || !s.profile) return null
    const today = toLocalDate()
    if (questStatus(quest, s.completions, today, s.profile.settings.weekStartsOn) === 'done') return null

    const before = snapshotLevels(s)
    const beforeMilestones = new Set(unlockedMilestones(s))
    const streak = streakIfCompletedToday(s.completions, today)
    const base = baseXp(quest)
    const now = new Date()
    const validSkillIds = quest.skillIds.filter((sid) => s.skills[sid])
    const completion: Completion = {
      id: uid(), questId: quest.id, questTitle: quest.title, skillIds: validSkillIds,
      xp: awardedXp(base, streak), baseXp: base, completedAt: now.toISOString(), date: toLocalDate(now),
    }
    const completions = [...s.completions, completion]
    const after = snapshotLevels({ completions, skills: s.skills })

    const levelUps: LevelUp[] = []
    if (after.player > before.player) levelUps.push({ kind: 'player', from: before.player, to: after.player })
    for (const [sid, lvl] of Object.entries(after.skills)) {
      if (lvl > (before.skills[sid] ?? 1)) levelUps.push({ kind: 'skill', skillId: sid, from: before.skills[sid] ?? 1, to: lvl })
    }
    const newMilestones = unlockedMilestones({ ...s, completions }).filter(
      (m) => !beforeMilestones.has(m) && !s.seenMilestones.includes(m),
    )
    set({ completions, seenMilestones: [...s.seenMilestones, ...newMilestones] })
    return { completion, levelUps, newMilestones, streak }
  },
  undoCompletion(completionId) {
    set({ completions: get().completions.filter((c) => c.id !== completionId) })
  },

  exportJson() {
    const { schemaVersion, profile, skills, quests, completions, seenMilestones } = get()
    return JSON.stringify({ schemaVersion, profile, skills, quests, completions, seenMilestones }, null, 2)
  },
  importJson(json) {
    const data = migrate(JSON.parse(json))
    set({ ...data })
  },
  resetAll() {
    localStorageAdapter.clear()
    set({ ...emptyState() })
  },
}))

// ---- automatic persistence ----
let saveTimer: ReturnType<typeof setTimeout> | undefined
function persistNow() {
  const { schemaVersion, profile, skills, quests, completions, seenMilestones } = useGameStore.getState()
  localStorageAdapter.save({ schemaVersion, profile, skills, quests, completions, seenMilestones })
}
useGameStore.subscribe((state, prev) => {
  if (
    state.profile === prev.profile && state.skills === prev.skills && state.quests === prev.quests &&
    state.completions === prev.completions && state.seenMilestones === prev.seenMilestones
  ) return
  // reset wipes storage first; don't immediately re-save an empty shell over it
  if (!state.profile && !Object.keys(state.skills).length && !state.completions.length && !prev.profile) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(persistNow, 150)
})
if (typeof window !== 'undefined') {
  const flush = () => { if (saveTimer) { clearTimeout(saveTimer); saveTimer = undefined; persistNow() } }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
}
