import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from './useGameStore'
import { SCHEMA_VERSION, emptyState, migrate } from './migrations'
import { addDays, toLocalDate } from '../domain/dates'
import { totalXp, playerLevel } from '../domain/progress'
import { currentStreak, longestStreak } from '../domain/streaks'
import { ACCESSORY_SLOTS, ITEMS, earnedItemIds, equipped, owns } from '../domain/items'
import { coinBalance, coinsEarned } from '../domain/coins'
import { CAMPAIGN_TEMPLATES, campaignProgress } from '../domain/campaigns'
import { TREE_TEMPLATES, buildTree, treeTemplateFor, treeViews } from '../domain/trees'
import { missionDone, weeklyMissions } from '../domain/missions'
import { recommend } from '../domain/recommend'
import { regionViews } from '../domain/map'
import { BOSS_TEMPLATES, bossProgress, scaleBoss, weeklyBossTemplate } from '../domain/bosses'
import { activityCalendar, records, weeklyHistory } from '../domain/stats'
import { codeTransport, teamTotal } from '../domain/challenges'
import { buildShowcaseState } from '../domain/showcase'
import type { Completion, GameState } from '../domain/types'

const S = () => useGameStore.getState()
const reset = () => { useGameStore.setState({ ...emptyState(), mode: 'real' }); S().createProfile('Alex', 'Star', '#7C5CFF') }
const comp = (date: string, over: Partial<Completion> = {}): Completion => ({ id: Math.random().toString(36), questId: 'q', questTitle: 'Q', skillIds: [], xp: 50, baseXp: 50, completedAt: `${date}T10:00:00.000Z`, date, ...over })
const today = () => toLocalDate()

/** a realistic V2 save */
const v2 = () => ({
  schemaVersion: 2,
  profile: { id: 'p', name: 'Alex', avatarIcon: 'Star', avatarColor: '#fff', createdAt: '2026-01-01T00:00:00.000Z', settings: { weekStartsOn: 1, sound: true, haptics: true, reducedMotion: 'system' } },
  skills: { a: { id: 'a', name: 'Football', icon: 'Goal', color: '#9BD94A', category: 'Sport', archived: false, createdAt: '2026-01-01T00:00:00.000Z', order: 0 } },
  quests: { q: { id: 'q', title: 'Drills', skillIds: ['a'], difficulty: 'medium', recurrence: 'daily', tier: 'side', archived: false, createdAt: '2026-01-01T00:00:00.000Z' } },
  completions: Array.from({ length: 30 }, (_, i) => comp(addDays('2026-02-01', i), { id: `c${i}`, skillIds: ['a'], xp: 100, baseXp: 80 })),
  seenMilestones: ['first-quest'], bosses: {}, challenges: { x: { id: 'x', title: 'T', skillName: 'Any', target: 5, days: 7, creator: 'Alex', role: 'host', startedAt: '2026-02-01T00:00:00.000Z', createdAt: '2026-02-01T00:00:00.000Z', results: [], transport: 'code' } },
  cosmetics: { theme: 'tide', nova: 'ember' }, plusDemo: false, seenBadges: ['badge:a:5'],
})

describe('v2 -> v3 migration', () => {
  it('keeps every bit of progress and adds the new systems', () => {
    const old = v2(); const s = migrate(structuredClone(old))
    expect(s.schemaVersion).toBe(SCHEMA_VERSION)
    for (const k of ['profile', 'skills', 'quests', 'completions', 'seenMilestones', 'challenges', 'seenBadges'] as const) expect(s[k]).toEqual(old[k])
    expect(totalXp(s)).toBe(3000)
    expect(s.cosmetics.theme).toBe('tide'); expect(s.cosmetics.nova).toBe('ember')
    expect(s.trees.a.nodes.length).toBeGreaterThan(5)
    expect(s.trees.a.template).toBe('football')
    expect(s.notes).toContain('welcome-v3')
  })
  it('owns earned items at once, so nobody is flooded with unlocks', () => {
    const s = migrate(v2())
    expect(earnedItemIds(s).filter((i) => !s.unlocked.includes(i))).toEqual([])
    expect(s.unlocked).toContain('face:gold') // 7-day streak
    expect(equipped(s, 'nova')).toBe('ember')
    expect(coinBalance(s)).toBeGreaterThan(0)
  })
  it('v1 saves go all the way to v3', () => {
    const { bosses: _b, challenges: _c, cosmetics: _d, plusDemo: _p, seenBadges: _s, ...v1 } = v2()
    const s = migrate({ ...v1, schemaVersion: 1 })
    expect(s.completions).toHaveLength(30); expect(s.trees.a).toBeTruthy(); expect(s.cosmetics.theme).toBe('aurora')
  })
  it('is stable: migrating a v3 save again changes nothing', () => {
    const s = migrate(v2()); expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
  it('rejects damaged or newer data', () => {
    expect(() => migrate({ schemaVersion: 2 })).toThrow(); expect(() => migrate({ ...v2(), schemaVersion: 99 })).toThrow()
  })
})

describe('content', () => {
  it('has 20+ accessories across every accessory slot, each with a real unlock route', () => {
    expect(ITEMS.filter((i) => ACCESSORY_SLOTS.includes(i.slot)).length).toBeGreaterThanOrEqual(20)
    for (const s of ACCESSORY_SLOTS) expect(ITEMS.some((i) => i.slot === s)).toBe(true)
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
    for (const i of ITEMS) if (i.unlock.kind === 'boss') { const k = i.unlock.key; expect(BOSS_TEMPLATES.some((b) => b.key === k)).toBe(true) }
  })
  it('skill tree templates are valid graphs', () => {
    for (const t of TREE_TEMPLATES) {
      const { nodes } = buildTree(t.key)
      expect(nodes).toHaveLength(9)
      const ids = new Set(nodes.map((n) => n.id))
      for (const n of nodes) for (const p of n.parents) { expect(ids.has(p)).toBe(true); expect(nodes.find((x) => x.id === p)!.y).toBeLessThan(n.y) }
      expect(new Set(nodes.map((n) => `${n.x},${n.y}`)).size).toBe(9)
    }
    expect(treeTemplateFor('Quran Memorisation')).toBe('quran'); expect(treeTemplateFor('Arabic')).toBe('arabic'); expect(treeTemplateFor('Guitar')).toBe('journey')
  })
})

describe('rest never punishes', () => {
  it('rest days bridge a streak without counting', () => {
    const c = ['2026-03-01', '2026-03-02', '2026-03-05'].map((d) => comp(d))
    expect(currentStreak(c, '2026-03-05')).toBe(1)
    expect(currentStreak(c, '2026-03-05', ['2026-03-03', '2026-03-04'])).toBe(3)
    expect(longestStreak(c, ['2026-03-03', '2026-03-04'])).toBe(3)
  })
  it('coming back after a few days keeps the streak automatically', () => {
    reset()
    const t = today()
    useGameStore.setState({ completions: [comp(addDays(t, -5)), comp(addDays(t, -4))] })
    expect(S().refreshDay()).toBe(3)
    expect(currentStreak(S().completions, t, S().restDays)).toBe(2)
    expect(S().refreshDay()).toBe(0)
  })
})

describe('campaigns', () => {
  beforeEach(reset)
  it('each finished objective opens the next, undo steps back, finishing pays out', () => {
    const t = CAMPAIGN_TEMPLATES.find((x) => x.key === 'home-cook')!
    const id = S().addCampaign({ title: t.title, description: '', icon: t.icon, color: t.color, steps: t.steps, template: t.key })
    const p = () => campaignProgress(S().campaigns[id], S().completions)
    expect(p().steps.map((s) => s.state)).toEqual(['current', 'locked', 'locked', 'locked', 'locked'])
    expect(S().completeStep(id)!.stepDone).toBeUndefined()
    const r = S().completeStep(id)!
    expect(r.stepDone?.index).toBe(0); expect(p().current?.id).toBe('s1')
    S().undoCompletion(r.completion.id)
    expect(p().current?.id).toBe('s0')
    let last = null
    for (let i = 0; i < 20; i++) { const x = S().completeStep(id); if (!x) break; last = x }
    expect(last!.campaignDone?.id).toBe(id)
    expect(last!.newItems).toContain('form:sage')
    expect(p().done).toBe(true); expect(S().completeStep(id)).toBeNull()
  })
})

describe('skill trees', () => {
  beforeEach(reset)
  it('nodes open by real practice, need their parents and cannot be claimed early', () => {
    const sk = S().addSkill({ name: 'Football', icon: 'Goal', color: '#fff' })
    expect(S().unlockNode(sk, 'n0')).toBeNull()
    const q = S().addQuest({ title: 'Drill', skillIds: [sk], difficulty: 'easy', recurrence: 'once', tier: 'side' })
    S().completeQuest(q)
    expect(treeViews(S().trees[sk], sk, S().completions)[0].state).toBe('ready')
    expect(S().unlockNode(sk, 'n1')).toBeNull()
    const before = coinsEarned(S())
    expect(S().unlockNode(sk, 'n0')).not.toBeNull()
    expect(coinsEarned(S())).toBe(before + 5)
  })
  it('players can add, edit and remove their own milestones', () => {
    const sk = S().addSkill({ name: 'Chess', icon: 'Brain', color: '#fff' })
    const id = S().saveNode(sk, { title: 'Learn an opening', icon: 'Star', parents: ['n0'], goal: { type: 'check' } })!
    const n = S().trees[sk].nodes.find((x) => x.id === id)!
    expect(S().trees[sk].nodes.filter((x) => x.x === n.x && x.y === n.y)).toHaveLength(1)
    S().saveNode(sk, { ...n, title: 'Learn two openings' })
    expect(S().trees[sk].nodes.find((x) => x.id === id)!.title).toBe('Learn two openings')
    S().removeNode(sk, 'n1')
    for (const x of S().trees[sk].nodes) for (const p of x.parents) expect(S().trees[sk].nodes.some((y) => y.id === p)).toBe(true)
    S().deleteSkill(sk); expect(S().trees[sk]).toBeUndefined()
  })
})

describe('coins and shop', () => {
  beforeEach(reset)
  it('spending coins never touches XP and cannot overdraw', () => {
    expect(S().buyItem('neck:bow')).toBe(false)
    for (let i = 0; i < 6; i++) S().completeQuest(S().addQuest({ title: `T${i}`, skillIds: [], difficulty: 'hard', recurrence: 'once', tier: 'side' }))
    const xp = totalXp(S()); const bal = coinBalance(S())
    expect(bal).toBeGreaterThanOrEqual(40)
    expect(S().buyItem('neck:bow')).toBe(true)
    expect(coinBalance(S())).toBe(bal - 40); expect(totalXp(S())).toBe(xp)
    expect(S().buyItem('neck:bow')).toBe(false)
    S().equip('neck', 'bow'); expect(S().cosmetics.neck).toBe('bow')
    S().equip('neck', ''); expect(S().cosmetics.neck).toBe('')
  })
  it('locked items cannot be equipped and Plus items need demo mode', () => {
    S().equip('head', 'dawn'); expect(S().cosmetics.head).toBe('')
    expect(owns(S(), 'theme:void')).toBe(false)
    S().setPlusDemo(true); S().equip('theme', 'void'); expect(equipped(S(), 'theme')).toBe('void')
    S().setPlusDemo(false); expect(equipped(S(), 'theme')).toBe('aurora')
  })
  it('custom XP cannot mint endless coins', () => {
    const r = S().completeQuest(S().addQuest({ title: 'Huge', skillIds: [], difficulty: 'epic', customXp: 5000, recurrence: 'once', tier: 'side' }))!
    expect(S().completions[0].baseXp).toBe(5000); expect(r.coins).toBeLessThan(300)
  })
})

describe('missions', () => {
  beforeEach(reset)
  it('builds a stable board from workload, swaps suggestions and pays automatically', () => {
    S().addSkill({ name: 'Coding', icon: 'Code', color: '#fff' })
    const q = S().addQuest({ title: 'Own quest', skillIds: [], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    S().refreshDay()
    const board = S().missions!
    expect(board.items).toHaveLength(3); expect(board.items[0].ref).toBe(q)
    S().refreshDay(); expect(S().missions).toBe(board)
    const tpl = board.items.find((m) => m.kind === 'template')!
    S().swapMission(tpl.id)
    expect(S().missions!.items).toHaveLength(3); expect(S().missions!.items.some((m) => m.ref === tpl.ref)).toBe(false)
    const res = S().completeQuest(q)!
    expect(missionDone(S().missions!.items[0], { ...S(), today: today() })).toBe(true)
    expect(Object.keys(S().claims)).toContain(`d:${today()}:q-${q}`)
    S().undoCompletion(res.completion.id)
    expect(Object.keys(S().claims)).not.toContain(`d:${today()}:q-${q}`)
    const t2 = S().missions!.items.find((m) => m.kind === 'template')!
    expect(S().completeTemplate(t2.ref)).not.toBeNull(); expect(S().completeTemplate(t2.ref)).toBeNull()
    S().setPrefs({ workload: 'light' }); expect(S().missions!.items.length).toBeLessThanOrEqual(3)
    S().setPrefs({ workload: 'full' }); expect(S().missions!.items).toHaveLength(5)
    expect(S().missions!.items.some((m) => m.ref === t2.ref)).toBe(true)
  })
  it('weekly missions are always reachable', () => {
    for (const w of ['light', 'steady', 'full'] as const) { S().setPrefs({ workload: w }); const m = weeklyMissions(S(), today()); expect(m).toHaveLength(3); for (const x of m) expect(x.target).toBeGreaterThan(0) }
  })
})

describe('recommendations', () => {
  it('favour the player\'s skills, interests, goals and quiet skills, and skip what they already have', () => {
    reset()
    S().addSkill({ name: 'Football', icon: 'Goal', color: '#fff' })
    const r = recommend(S(), '2026-04-01', { limit: 4 })
    expect(r.slice(0, 2).every((x) => x.template.cat === 'football')).toBe(true)
    S().addQuest({ title: r[0].template.title, skillIds: [], difficulty: 'easy', recurrence: 'daily', tier: 'side', templateId: r[0].template.id })
    expect(recommend(S(), '2026-04-01', { limit: 20 }).some((x) => x.template.id === r[0].template.id)).toBe(false)
    S().setPrefs({ interests: ['cooking'] })
    expect(recommend(S(), '2026-04-01', { limit: 6 }).some((x) => x.template.cat === 'cooking')).toBe(true)
  })
})

describe('bosses, map, stats, challenges', () => {
  it('difficulty scales work and reward; phases advance with damage', () => {
    const t = BOSS_TEMPLATES[0]; const hard = scaleBoss(t, 'legend')
    expect(hard.objective.target).toBeGreaterThan(t.objective.target); expect(hard.xpReward).toBeGreaterThan(t.xpReward)
    reset()
    const id = S().addBoss({ name: 'B', description: '', art: 'hydra', color: '#ffffff', objective: { type: 'completions', target: 4 }, xpReward: 100, phases: 2 })
    const p = () => bossProgress(S().bosses[id], S())
    expect(p().phase).toBe(1)
    for (let i = 0; i < 2; i++) S().completeQuest(S().addQuest({ title: `T${i}`, skillIds: [], difficulty: 'easy', recurrence: 'once', tier: 'side' }))
    expect(p().phase).toBe(2); expect(weeklyBossTemplate('2026-12-21').key).toBe(weeklyBossTemplate('2026-12-21').key)
  })
  it('regions open by level and chart when their tasks are done', () => {
    const v = regionViews(emptyState()); expect(v[0].open).toBe(true); expect(v.slice(1).every((r) => !r.open)).toBe(true)
  })
  it('calendar, history and records agree with the log', () => {
    const s: GameState = { ...emptyState(), completions: [comp('2026-04-01'), comp('2026-04-01'), comp('2026-04-03')], restDays: ['2026-04-02'] }
    const cells = activityCalendar(s, '2026-04-03', 4).flat()
    expect(cells).toHaveLength(28); expect(cells.reduce((n, c) => n + c.xp, 0)).toBe(150); expect(cells.find((c) => c.date === '2026-04-02')!.rest).toBe(true)
    expect(weeklyHistory(s, '2026-04-03', 2)[1]).toMatchObject({ xp: 150, count: 3, days: 2 })
    expect(records(s, '2026-04-03')).toMatchObject({ bestDayXp: 100, bestDay: '2026-04-01', longest: 2 })
  })
  it('team mode survives the code and old codes still open', () => {
    reset()
    const id = S().addChallenge({ title: 'Team', skillName: 'Any', target: 10, days: 7, mode: 'team' })
    const c = S().challenges[id]
    expect(codeTransport.decodeChallenge(codeTransport.encodeChallenge(c))?.mode).toBe('team')
    S().addChallengeResult(id, { name: 'Sam', completions: 4, target: 10, xp: 100 })
    expect(teamTotal(S().challenges[id], 3)).toBe(7)
    const old = 'LU1.' + btoa(JSON.stringify({ i: 'z', t: 'Old', s: 'Any', n: 5, d: 7, c: 'Sam' })).replace(/=+$/, '')
    expect(codeTransport.decodeChallenge(old)).toMatchObject({ title: 'Old', target: 5 }); expect(codeTransport.decodeChallenge(old)?.mode).toBeUndefined()
  })
})

describe('showcase', () => {
  it('is a high-level hero with something ready to demonstrate, and leaves real data alone', () => {
    const s = buildShowcaseState()
    expect(playerLevel(s).level).toBeGreaterThanOrEqual(20)
    expect(s.unlocked.length).toBeGreaterThan(40)
    expect(coinBalance(s)).toBeGreaterThan(100)
    expect(bossProgress(s.bosses.titan, s).remaining).toBe(1)
    expect(campaignProgress(s.campaigns.cGcse, s.completions).current?.count).toBe(5)
    expect(treeViews(s.trees.rev, 'rev', s.completions).some((n) => n.state === 'ready')).toBe(true)
    reset(); const name = S().profile!.name; const n = S().completions.length
    S().enterShowcase(); S().completeQuest('qRev'); S().buyItem('neck:bow'); S().refreshDay(); S().exitShowcase()
    expect(S().profile!.name).toBe(name); expect(S().completions).toHaveLength(n); expect(S().purchases).toHaveLength(0)
  })
})
