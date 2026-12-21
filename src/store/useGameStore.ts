import { create } from 'zustand'
import type {
  Boss, BossObjective, Challenge, ChallengeResult, Completion, Difficulty, GameState, Profile, Quest, Recurrence, Settings, Skill, Tier,
} from '../domain/types'
import { baseXp, awardedXp } from '../domain/xp'
import { questStatus } from '../domain/quests'
import { streakIfCompletedToday } from '../domain/streaks'
import { toLocalDate } from '../domain/dates'
import { snapshotLevels } from '../domain/progress'
import { unlockedMilestones } from '../domain/milestones'
import { defeatedBossIds } from '../domain/bosses'
import { SKILL_MILESTONES, badgeId } from '../domain/skillpath'
import type { SharedChallenge } from '../domain/challenges'
import { buildShowcaseState } from '../domain/showcase'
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
export interface BossInput {
  name: string; description: string; art: Boss['art']; color: string; objective: BossObjective; xpReward: number; template?: string; plus?: boolean
}
export interface ChallengeInput { title: string; skillName: string; skillId?: string; target: number; days: number }

export interface LevelUp { kind: 'player' | 'skill'; skillId?: string; from: number; to: number }
export interface BadgeUnlock { skillId: string; level: number }
export interface CompleteResult {
  completion: Completion
  levelUps: LevelUp[]
  newMilestones: string[]
  bossesDefeated: Boss[]
  badges: BadgeUnlock[]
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
  addBoss(i: BossInput): string
  deleteBoss(id: string): void
  addChallenge(i: ChallengeInput): string
  acceptChallenge(shared: SharedChallenge, skillId?: string): string | null
  addChallengeResult(challengeId: string, r: Pick<ChallengeResult, 'name' | 'completions' | 'target' | 'xp'>): void
  deleteChallenge(id: string): void
  setCosmetic(kind: 'theme' | 'nova', key: string): void
  setPlusDemo(on: boolean): void
  enterShowcase(): void
  exitShowcase(): void
  exportJson(): string
  importJson(json: string): void
  resetAll(): void
}

export type GameStore = GameState & Actions & { hydrated: boolean; mode: 'real' | 'showcase' }

const initial = localStorageAdapter.load() ?? emptyState()

const DATA_KEYS = ['schemaVersion', 'profile', 'skills', 'quests', 'completions', 'seenMilestones', 'bosses', 'challenges', 'cosmetics', 'plusDemo', 'seenBadges'] as const
const pickData = (s: GameState): GameState => Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as GameState

/** Real data parked in memory while Showcase Mode is active. Storage is never touched in showcase. */
let parkedReal: GameState | null = null

export const useGameStore = create<GameStore>((set, get) => ({
  ...initial,
  hydrated: true,
  mode: 'real',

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
    const quests: Record<string, Quest> = {}
    for (const q of Object.values(get().quests)) {
      quests[q.id] = q.skillIds.includes(id) ? { ...q, skillIds: q.skillIds.filter((x) => x !== id) } : q
    }
    // bosses / challenges scoped to this skill fall back to "any skill"
    const bosses: Record<string, Boss> = {}
    for (const b of Object.values(get().bosses)) {
      bosses[b.id] = b.objective.type === 'completions' && b.objective.skillId === id
        ? { ...b, objective: { ...b.objective, skillId: undefined } } : b
    }
    const challenges: Record<string, Challenge> = {}
    for (const c of Object.values(get().challenges)) challenges[c.id] = c.skillId === id ? { ...c, skillId: undefined } : c
    set({ skills: rest, quests, bosses, challenges })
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
    const beforeBosses = new Set(defeatedBossIds(s))
    const streak = streakIfCompletedToday(s.completions, today)
    const base = baseXp(quest)
    const now = new Date()
    const validSkillIds = quest.skillIds.filter((sid) => s.skills[sid])
    const completion: Completion = {
      id: uid(), questId: quest.id, questTitle: quest.title, skillIds: validSkillIds,
      xp: awardedXp(base, streak), baseXp: base, completedAt: now.toISOString(), date: toLocalDate(now), rec: quest.recurrence,
    }
    const completions = [...s.completions, completion]
    const next = { ...s, completions }
    const after = snapshotLevels(next)

    const levelUps: LevelUp[] = []
    if (after.player > before.player) levelUps.push({ kind: 'player', from: before.player, to: after.player })
    const badges: BadgeUnlock[] = []
    for (const [sid, lvl] of Object.entries(after.skills)) {
      const was = before.skills[sid] ?? 1
      if (lvl > was) {
        levelUps.push({ kind: 'skill', skillId: sid, from: was, to: lvl })
        for (const m of SKILL_MILESTONES) {
          if (m.level > was && m.level <= lvl && !s.seenBadges.includes(badgeId(sid, m.level))) badges.push({ skillId: sid, level: m.level })
        }
      }
    }
    const newMilestones = unlockedMilestones(next).filter((m) => !beforeMilestones.has(m) && !s.seenMilestones.includes(m))
    const bossesDefeated = defeatedBossIds(next).filter((b) => !beforeBosses.has(b)).map((b) => s.bosses[b])
    set({
      completions,
      seenMilestones: [...s.seenMilestones, ...newMilestones],
      seenBadges: [...s.seenBadges, ...badges.map((b) => badgeId(b.skillId, b.level))],
    })
    return { completion, levelUps, newMilestones, bossesDefeated, badges, streak }
  },
  undoCompletion(completionId) {
    set({ completions: get().completions.filter((c) => c.id !== completionId) })
  },

  addBoss(i) {
    const id = uid()
    const now = new Date().toISOString()
    const boss: Boss = {
      id, name: i.name.trim() || 'Boss', description: i.description.trim(), art: i.art, color: i.color,
      objective: i.objective, xpReward: Math.max(10, Math.min(5000, Math.round(i.xpReward))), startedAt: now, createdAt: now,
      template: i.template, plus: i.plus,
    }
    set({ bosses: { ...get().bosses, [id]: boss } })
    return id
  },
  deleteBoss(id) {
    const { [id]: _r, ...rest } = get().bosses
    set({ bosses: rest })
  },

  addChallenge(i) {
    const id = uid()
    const now = new Date().toISOString()
    const c: Challenge = {
      id, title: i.title.trim(), skillName: i.skillName.trim() || 'Any skill', skillId: i.skillId,
      target: Math.max(1, Math.round(i.target)), days: Math.max(1, Math.round(i.days)),
      creator: get().profile?.name ?? 'Player', role: 'host', startedAt: now, createdAt: now, results: [], transport: 'code',
    }
    set({ challenges: { ...get().challenges, [id]: c } })
    return id
  },
  acceptChallenge(shared, skillId) {
    if (get().challenges[shared.id]) return null
    const now = new Date().toISOString()
    const c: Challenge = {
      id: shared.id, title: shared.title, skillName: shared.skillName, skillId, target: shared.target, days: shared.days,
      creator: shared.creator, role: 'guest', startedAt: now, createdAt: now, results: [], transport: 'code',
    }
    set({ challenges: { ...get().challenges, [c.id]: c } })
    return c.id
  },
  addChallengeResult(challengeId, r) {
    const c = get().challenges[challengeId]
    if (!c) return
    const mine = c.results.filter((x) => x.name.toLowerCase() !== r.name.toLowerCase()) // newest report per person wins
    const res: ChallengeResult = { id: uid(), ...r, reportedAt: new Date().toISOString(), verified: false }
    set({ challenges: { ...get().challenges, [challengeId]: { ...c, results: [...mine, res] } } })
  },
  deleteChallenge(id) {
    const { [id]: _r, ...rest } = get().challenges
    set({ challenges: rest })
  },

  setCosmetic(kind, key) {
    set({ cosmetics: { ...get().cosmetics, [kind]: key } })
  },
  setPlusDemo(on) {
    set({ plusDemo: on })
  },

  enterShowcase() {
    if (get().mode === 'showcase') return
    flushSave()
    parkedReal = pickData(get())
    set({ ...buildShowcaseState(), mode: 'showcase' })
  },
  exitShowcase() {
    if (get().mode !== 'showcase') return
    const real = parkedReal ?? localStorageAdapter.load() ?? emptyState()
    parkedReal = null
    set({ ...real, mode: 'real' })
  },

  exportJson() {
    return JSON.stringify(pickData(get()), null, 2)
  },
  importJson(json) {
    if (get().mode === 'showcase') throw new Error('Exit Showcase Mode before importing a backup')
    const data = migrate(JSON.parse(json))
    set({ ...data })
  },
  resetAll() {
    if (get().mode === 'showcase') { set({ ...buildShowcaseState(), mode: 'showcase' }); return }
    localStorageAdapter.clear()
    set({ ...emptyState() })
  },
}))

// ---- automatic persistence (real data only; Showcase Mode never writes) ----
let saveTimer: ReturnType<typeof setTimeout> | undefined
function persistNow() {
  const st = useGameStore.getState()
  if (st.mode === 'showcase') return
  localStorageAdapter.save(pickData(st))
}
function flushSave() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = undefined; persistNow() }
}
useGameStore.subscribe((state, prev) => {
  if (state.mode === 'showcase' || prev.mode === 'showcase') return
  if (DATA_KEYS.every((k) => state[k] === prev[k])) return
  // reset wipes storage first; don't immediately re-save an empty shell over it
  if (!state.profile && !Object.keys(state.skills).length && !state.completions.length && !prev.profile) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(persistNow, 150)
})
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSave())
}
