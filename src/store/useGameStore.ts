import { create } from 'zustand'
import type {
  Boss, BossDifficulty, BossObjective, Campaign, CampaignStep, Challenge, ChallengeResult, Completion, CosmeticSlot, Difficulty, GameState, Goals, NovaColors,
  Prefs, Profile, ShipColors, ShipSystem, Quest, Recurrence, Settings, Skill, SkillTree, Tier, TreeNode,
} from '../domain/types'
import { DIFFICULTY_XP, baseXp, awardedXp } from '../domain/xp'
import { questStatus } from '../domain/quests'
import { autoRestDays, currentStreak, streakIfCompletedToday } from '../domain/streaks'
import { addDays, toLocalDate } from '../domain/dates'
import { campaignProgress, completedCampaignIds, stepKey } from '../domain/campaigns'
import { defaultTree, placeChild, treeViews } from '../domain/trees'
import { buildMissions, missionExists, syncClaims } from '../domain/missions'
import { earnedItemIds, itemById, owns, OPTIONAL_SLOTS } from '../domain/items'
import { coinBalance, coinsEarned } from '../domain/coins'
import { skillForCategory, templateById } from '../domain/library'
import { chartedRegions, regionByKey, regionViews, signalOf } from '../domain/map'
import { systemByKey, systemValue, upgradeCost } from '../domain/ship'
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
  minutes?: number
  templateId?: string
}
export interface CampaignInput { title: string; description: string; icon: string; color: string; skillId?: string; steps: Omit<CampaignStep, 'id'>[]; template?: string }
export interface BossInput {
  name: string; description: string; art: Boss['art']; color: string; objective: BossObjective; xpReward: number; template?: string; plus?: boolean
  difficulty?: BossDifficulty; phases?: number; weekly?: string
}
export interface ChallengeInput { title: string; skillName: string; skillId?: string; target: number; days: number; mode?: 'versus' | 'team' }

export interface LevelUp { kind: 'player' | 'skill'; skillId?: string; from: number; to: number }
export interface BadgeUnlock { skillId: string; level: number }
export interface CompleteResult {
  completion: Completion
  levelUps: LevelUp[]
  newMilestones: string[]
  bossesDefeated: Boss[]
  badges: BadgeUnlock[]
  streak: number
  /** coins gained by this action, everything included */
  coins: number
  /** item ids that became yours */
  newItems: string[]
  campaignDone?: Campaign
  stepDone?: { campaign: Campaign; index: number }
  regionsCharted: string[]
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
  /** complete a library template straight from the mission board, without adding it to the quest list */
  completeTemplate(templateId: string): CompleteResult | null
  completeStep(campaignId: string): CompleteResult | null
  /** answer a destination's special mission, once */
  completeSignal(key: string): CompleteResult | null
  undoCompletion(completionId: string): void
  addCampaign(i: CampaignInput): string
  updateCampaign(id: string, i: Partial<Omit<CampaignInput, 'steps'>> & { steps?: CampaignStep[] }): void
  deleteCampaign(id: string): void
  setTree(skillId: string, tree: SkillTree): void
  unlockNode(skillId: string, nodeId: string): { newItems: string[] } | null
  saveNode(skillId: string, node: Omit<TreeNode, 'id' | 'x' | 'y'> & { id?: string }): string | null
  removeNode(skillId: string, nodeId: string): void
  buyItem(id: string): boolean
  equip(slot: CosmeticSlot, key: string): void
  setNovaColors(c: NovaColors): void
  clearFresh(ids?: string[]): void
  /** opens the day: records missed days as rest, builds the mission board. Returns how many rest days were added. */
  refreshDay(today?: string): number
  swapMission(id: string): void
  setPrefs(p: Partial<Prefs>): void
  setGoals(g: Partial<Goals>): void
  toggleRest(date: string): void
  /** flies to a destination. Returns null when the ship cannot get there yet. */
  travel(region: string): { from: string; first: boolean; charted: boolean; newItems: string[] } | null
  /** fits the next mark of a system, paid in coins */
  upgradeShip(k: ShipSystem): number | null
  renameShip(name: string): void
  setShipColors(c: ShipColors): void
  dismissNote(key: string): void
  addBoss(i: BossInput): string
  deleteBoss(id: string): void
  addChallenge(i: ChallengeInput): string
  acceptChallenge(shared: SharedChallenge, skillId?: string): string | null
  addChallengeResult(challengeId: string, r: Pick<ChallengeResult, 'name' | 'completions' | 'target' | 'xp'>): void
  deleteChallenge(id: string): void
  setPlusDemo(on: boolean): void
  enterShowcase(): void
  exitShowcase(): void
  exportJson(): string
  importJson(json: string): void
  resetAll(): void
}

export type GameStore = GameState & Actions & { hydrated: boolean; mode: 'real' | 'showcase' }

const initial = localStorageAdapter.load() ?? emptyState()

const DATA_KEYS = ['schemaVersion', 'profile', 'skills', 'quests', 'completions', 'seenMilestones', 'bosses', 'challenges', 'cosmetics', 'plusDemo', 'seenBadges',
  'campaigns', 'trees', 'missions', 'claims', 'purchases', 'unlocked', 'fresh', 'restDays', 'prefs', 'goals', 'mapAt', 'notes', 'ship', 'discovered'] as const
const pickData = (s: GameState): GameState => Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as GameState

/** Real data parked in memory while Showcase Mode is active. Storage is never touched in showcase. */
let parkedReal: GameState | null = null

/** Items earned by the current state that are not owned yet. Once owned, an item is never taken away. */
function newlyEarned(s: GameState): string[] {
  const own = new Set(s.unlocked)
  return earnedItemIds(s).filter((id) => !own.has(id))
}
const grant = (s: GameState, ids: string[]) => ({
  unlocked: [...s.unlocked, ...ids],
  fresh: [...s.fresh, ...ids.filter((id) => itemById.get(id)?.unlock.kind !== 'free')],
})

interface LogInput { questId: string; title: string; skillIds: string[]; base: number; rec?: Recurrence }
/** The one place where real-world effort enters the game. Everything else is derived from this log. */
function record(s: GameState, i: LogInput): { patch: Partial<GameState>; result: CompleteResult } {
  const now = new Date()
  const today = toLocalDate(now)
  const before = snapshotLevels(s)
  const beforeMilestones = new Set(unlockedMilestones(s))
  const beforeBosses = new Set(defeatedBossIds(s))
  const beforeCampaigns = new Set(completedCampaignIds(s))
  const beforeRegions = new Set(chartedRegions(s))
  const beforeCoins = coinsEarned(s)
  const restDays = s.restDays.filter((d) => d !== today) // doing something turns a rest day back into an active day
  const streak = streakIfCompletedToday(s.completions, today, restDays)
  const completion: Completion = {
    id: uid(), questId: i.questId, questTitle: i.title, skillIds: i.skillIds.filter((id) => s.skills[id]),
    xp: awardedXp(i.base, streak), baseXp: i.base, completedAt: now.toISOString(), date: today, rec: i.rec,
  }
  const next: GameState = { ...s, restDays, completions: [...s.completions, completion] }
  next.claims = syncClaims(next, today)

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
  const doneCampaign = completedCampaignIds(next).find((c) => !beforeCampaigns.has(c))
  const newItems = newlyEarned(next)
  return {
    patch: {
      completions: next.completions, restDays, claims: next.claims, ...grant(next, newItems),
      seenMilestones: [...s.seenMilestones, ...newMilestones],
      seenBadges: [...s.seenBadges, ...badges.map((b) => badgeId(b.skillId, b.level))],
    },
    result: {
      completion, levelUps, newMilestones, bossesDefeated, badges, streak, newItems,
      coins: Math.max(0, coinsEarned(next) - beforeCoins),
      campaignDone: doneCampaign ? s.campaigns[doneCampaign] : undefined,
      regionsCharted: chartedRegions(next).filter((r) => !beforeRegions.has(r)),
    },
  }
}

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
      notes: ['how-to-play'],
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
    set({ skills: { ...get().skills, [id]: skill }, trees: { ...get().trees, [id]: defaultTree(skill) } })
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
    const campaigns: Record<string, Campaign> = {}
    for (const c of Object.values(get().campaigns)) campaigns[c.id] = c.skillId === id ? { ...c, skillId: undefined } : c
    const { [id]: _tree, ...trees } = get().trees
    set({ skills: rest, quests, bosses, challenges, campaigns, trees })
  },

  addQuest(i) {
    const id = uid()
    const q: Quest = {
      id, title: i.title.trim(), notes: i.notes?.trim() || undefined, skillIds: i.skillIds,
      difficulty: i.difficulty, customXp: i.customXp, recurrence: i.recurrence, tier: i.tier,
      dueDate: i.dueDate || undefined, archived: false, createdAt: new Date().toISOString(),
      minutes: i.minutes, templateId: i.templateId,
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

    const { patch, result } = record(s, { questId: quest.id, title: quest.title, skillIds: quest.skillIds, base: baseXp(quest), rec: quest.recurrence })
    set(patch)
    return result
  },
  completeTemplate(templateId) {
    const s = get()
    const t = templateById.get(templateId)
    if (!t || !s.profile) return null
    const questId = `tpl:${t.id}`
    if (s.completions.some((c) => c.questId === questId && c.date === toLocalDate())) return null
    const skill = skillForCategory(t.cat, Object.values(s.skills))
    const { patch, result } = record(s, { questId, title: t.title, skillIds: skill ? [skill.id] : [], base: t.xp, rec: t.recurrence })
    set(patch)
    return result
  },
  completeStep(campaignId) {
    const s = get()
    const c = s.campaigns[campaignId]
    const step = c && campaignProgress(c, s.completions).current
    if (!c || !step || !s.profile) return null
    const { patch, result } = record(s, {
      questId: stepKey(c.id, step.id), title: step.title, skillIds: c.skillId ? [c.skillId] : [], base: DIFFICULTY_XP[step.difficulty],
    })
    set(patch)
    if (step.count + 1 >= step.target) result.stepDone = { campaign: c, index: c.steps.findIndex((x) => x.id === step.id) }
    return result
  },
  completeSignal(key) {
    const s = get()
    const at = signalOf(key)
    if (!at || !s.profile || regionViews(s).find((v) => v.region.key === at.region.key)?.signals[at.index].state !== 'open') return null
    const skill = skillForCategory(at.signal.cat, Object.values(s.skills))
    const { patch, result } = record(s, { questId: key, title: at.signal.title, skillIds: skill ? [skill.id] : [], base: DIFFICULTY_XP[at.signal.difficulty], rec: 'once' })
    set(patch)
    return result
  },
  undoCompletion(completionId) {
    const s = get()
    const completions = s.completions.filter((c) => c.id !== completionId)
    set({ completions, claims: syncClaims({ ...s, completions }, toLocalDate()) })
  },

  addCampaign(i) {
    const id = uid()
    const c: Campaign = {
      id, title: i.title.trim() || 'My campaign', description: i.description.trim(), icon: i.icon, color: i.color, skillId: i.skillId, template: i.template,
      steps: i.steps.map((x, n) => ({ ...x, id: `s${n}`, title: x.title.trim(), target: Math.max(1, Math.min(99, Math.round(x.target) || 1)) })),
      createdAt: new Date().toISOString(),
    }
    set({ campaigns: { ...get().campaigns, [id]: c } })
    return id
  },
  updateCampaign(id, i) {
    const c = get().campaigns[id]
    if (!c) return
    set({ campaigns: { ...get().campaigns, [id]: { ...c, ...i, title: (i.title ?? c.title).trim() || c.title } } })
  },
  deleteCampaign(id) {
    const { [id]: _r, ...rest } = get().campaigns
    set({ campaigns: rest })
  },

  setTree(skillId, tree) {
    if (!get().skills[skillId]) return
    set({ trees: { ...get().trees, [skillId]: tree } })
  },
  unlockNode(skillId, nodeId) {
    const s = get()
    const tree = s.trees[skillId]
    if (!tree || treeViews(tree, skillId, s.completions).find((n) => n.id === nodeId)?.state !== 'ready') return null
    const next: GameState = { ...s, trees: { ...s.trees, [skillId]: { ...tree, unlocked: { ...tree.unlocked, [nodeId]: new Date().toISOString() } } } }
    const newItems = newlyEarned(next)
    const fresh = unlockedMilestones(next).filter((m) => !s.seenMilestones.includes(m))
    set({ trees: next.trees, ...grant(next, newItems), seenMilestones: [...s.seenMilestones, ...fresh] })
    return { newItems }
  },
  saveNode(skillId, node) {
    const tree = get().trees[skillId]
    if (!tree || !node.title.trim()) return null
    const existing = tree.nodes.find((n) => n.id === node.id)
    if (existing) {
      const nodes = tree.nodes.map((n) => (n.id === existing.id ? { ...n, title: node.title.trim(), detail: node.detail?.trim() || undefined, icon: node.icon, goal: node.goal } : n))
      get().setTree(skillId, { ...tree, nodes })
      return existing.id
    }
    const parent = tree.nodes.find((n) => n.id === node.parents[0])
    const id = `c${uid().slice(0, 8)}`
    const at = parent ? placeChild(tree, parent) : { x: 2, y: 0 }
    get().setTree(skillId, { ...tree, nodes: [...tree.nodes, { ...node, ...at, id, title: node.title.trim(), detail: node.detail?.trim() || undefined, parents: parent ? [parent.id] : [] }] })
    return id
  },
  removeNode(skillId, nodeId) {
    const tree = get().trees[skillId]
    const gone = tree?.nodes.find((n) => n.id === nodeId)
    if (!tree || !gone || tree.nodes.length <= 1) return
    // children are re-attached to the removed node's parents so no branch is orphaned
    const nodes = tree.nodes.filter((n) => n.id !== nodeId).map((n) => (n.parents.includes(nodeId) ? { ...n, parents: [...new Set([...n.parents.filter((p) => p !== nodeId), ...gone.parents])] } : n))
    const { [nodeId]: _u, ...unlocked } = tree.unlocked
    get().setTree(skillId, { ...tree, nodes, unlocked })
  },

  buyItem(id) {
    const s = get()
    const item = itemById.get(id)
    if (!item || item.unlock.kind !== 'shop' || owns(s, id) || coinBalance(s) < item.unlock.coins) return false
    set({ purchases: [...s.purchases, { item: id, coins: item.unlock.coins, at: new Date().toISOString() }], unlocked: [...s.unlocked, id] })
    return true
  },
  equip(slot, key) {
    const s = get()
    if (key === '' ? !OPTIONAL_SLOTS.includes(slot) : !owns(s, `${slot}:${key}`)) return
    set({ cosmetics: { ...s.cosmetics, [slot]: key }, fresh: s.fresh.filter((f) => f !== `${slot}:${key}`) })
  },
  setNovaColors(c) {
    set({ cosmetics: { ...get().cosmetics, nova: 'custom', custom: c } })
  },
  clearFresh(ids) {
    if (!get().fresh.length) return
    set({ fresh: ids ? get().fresh.filter((f) => !ids.includes(f)) : [] })
  },

  refreshDay(today = toLocalDate()) {
    const s = get()
    if (!s.profile) return 0
    const missed = autoRestDays(s.completions, today, s.restDays, systemValue(s, 'shield'))
    const worthSaying = missed.length > 0 && currentStreak(s.completions, addDays(today, -missed.length), s.restDays) > 0
    const next: GameState = missed.length ? { ...s, restDays: [...s.restDays, ...missed] } : { ...s }
    if (next.missions?.date !== today) next.missions = buildMissions(next, today)
    else if (next.missions.items.some((m) => !missionExists(m, next, today))) {
      next.missions = buildMissions(next, today, next.missions.items.filter((m) => missionExists(m, next, today)), next.missions.skipped)
    } else if (!missed.length) return 0
    set({ restDays: next.restDays, missions: next.missions })
    return worthSaying ? missed.length : 0
  },
  swapMission(id) {
    const s = get()
    const m = s.missions
    const gone = m?.items.find((x) => x.id === id)
    if (!m || !gone) return
    const skipped = [...m.skipped, gone.ref]
    const at = m.items.indexOf(gone)
    const next = buildMissions(s, m.date, m.items.filter((x) => x.id !== id), skipped)
    // put the replacement where the old one was so the list does not jump
    const added = next.items.filter((x) => !m.items.some((y) => y.id === x.id))
    const kept = next.items.filter((x) => !added.includes(x))
    kept.splice(at, 0, ...added)
    set({ missions: { ...next, items: kept } })
  },
  setPrefs(p) {
    const s = get()
    const prefs = { ...s.prefs, ...p }
    const today = toLocalDate()
    // changing the workload rebuilds the board but keeps what is already done today
    const keep = (s.missions?.date === today ? s.missions.items : []).filter((m) => s.completions.some((c) => c.date === today && (c.questId === m.ref || c.questId === `tpl:${m.ref}`)))
    set({ prefs, missions: s.profile ? buildMissions({ ...s, prefs }, today, keep, []) : null })
  },
  setGoals(g) {
    set({ goals: { ...get().goals, ...g } })
  },
  toggleRest(date) {
    const r = get().restDays
    set({ restDays: r.includes(date) ? r.filter((d) => d !== date) : [...r, date] })
  },
  travel(region) {
    const s = get()
    const v = regionViews(s).find((x) => x.region.key === region)
    if (!v || !(v.open || v.ready)) return null
    if (v.open) { set({ mapAt: region }); return { from: s.mapAt, first: false, charted: false, newItems: [] } }
    const before = new Set(chartedRegions(s))
    const next: GameState = { ...s, mapAt: region, discovered: [...s.discovered, region] }
    const newItems = newlyEarned(next)
    set({ mapAt: region, discovered: next.discovered, ...grant(next, newItems) })
    return { from: regionByKey.has(s.mapAt) ? s.mapAt : 'camp', first: true, charted: chartedRegions(next).some((r) => !before.has(r)), newItems }
  },
  upgradeShip(k) {
    const s = get()
    const cost = upgradeCost(s, k)
    if (cost === null || coinBalance(s) < cost) return null
    const mark = s.ship[k] + 1
    set({ ship: { ...s.ship, [k]: mark }, purchases: [...s.purchases, { item: `${systemByKey[k].key}-mark:${mark}`, coins: cost, at: new Date().toISOString() }] })
    return mark
  },
  renameShip(name) {
    set({ ship: { ...get().ship, name: name.trim().slice(0, 20) || get().ship.name } })
  },
  setShipColors(c) {
    const s = get()
    set({ ship: { ...s.ship, colors: c }, cosmetics: { ...s.cosmetics, paint: 'custom' } })
  },
  dismissNote(key) {
    set({ notes: get().notes.filter((n) => n !== key) })
  },

  addBoss(i) {
    const id = uid()
    const now = new Date().toISOString()
    const boss: Boss = {
      id, name: i.name.trim() || 'Boss', description: i.description.trim(), art: i.art, color: i.color,
      objective: i.objective, xpReward: Math.max(10, Math.min(5000, Math.round(i.xpReward))), startedAt: now, createdAt: now,
      template: i.template, plus: i.plus, difficulty: i.difficulty, phases: i.phases, weekly: i.weekly,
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
      creator: get().profile?.name ?? 'Player', role: 'host', startedAt: now, createdAt: now, results: [], transport: 'code', mode: i.mode ?? 'versus',
    }
    set({ challenges: { ...get().challenges, [id]: c } })
    return id
  },
  acceptChallenge(shared, skillId) {
    if (get().challenges[shared.id]) return null
    const now = new Date().toISOString()
    const c: Challenge = {
      id: shared.id, title: shared.title, skillName: shared.skillName, skillId, target: shared.target, days: shared.days,
      creator: shared.creator, role: 'guest', startedAt: now, createdAt: now, results: [], transport: 'code', mode: shared.mode ?? 'versus',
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
