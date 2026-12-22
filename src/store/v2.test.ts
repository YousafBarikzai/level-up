import { beforeEach, describe, expect, it, vi } from 'vitest'

const mem = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
})

const { useGameStore } = await import('./useGameStore')
const { migrate } = await import('./migrations')
const { codeTransport, extractCode, challengeProgress } = await import('../domain/challenges')
const { totalXp } = await import('../domain/progress')
const { bossProgress } = await import('../domain/bosses')

const s = () => useGameStore.getState()
function setup() {
  s().resetAll()
  s().createProfile('Tester', 'Sword', '#7C5CFF')
  const skill = s().addSkill({ name: 'Revision', icon: 'BookOpen', color: '#6D7CFF' })
  return { skill }
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  mem.clear()
})

describe('boss battles', () => {
  it('lose health per completion, defeat pays XP once, and undo heals and removes the reward', () => {
    const { skill } = setup()
    const boss = s().addBoss({ name: 'Titan', description: '', art: 'titan', color: '#6D7CFF', objective: { type: 'completions', target: 2, skillId: skill }, xpReward: 150 })
    const q1 = s().addQuest({ title: 'A', skillIds: [skill], difficulty: 'easy', recurrence: 'once', tier: 'side' })
    const q2 = s().addQuest({ title: 'B', skillIds: [skill], difficulty: 'easy', recurrence: 'once', tier: 'side' })
    const base = () => totalXp(s())
    const r1 = s().completeQuest(q1)!
    expect(r1.bossesDefeated).toHaveLength(0)
    expect(bossProgress(s().bosses[boss], s()).hp).toBe(0.5)
    const before = base()
    const r2 = s().completeQuest(q2)!
    expect(r2.bossesDefeated.map((b) => b.id)).toEqual([boss])
    expect(base() - before).toBe(r2.completion.xp + 150)
    s().undoCompletion(r2.completion.id)
    expect(bossProgress(s().bosses[boss], s()).defeated).toBe(false)
    expect(base()).toBe(before)
  })

  it('streak and one-off objectives count the right things', () => {
    const { skill } = setup()
    const once = s().addBoss({ name: 'P', description: '', art: 'sloth', color: '#FF8A4C', objective: { type: 'oneoff', target: 1 }, xpReward: 50 })
    const daily = s().addQuest({ title: 'D', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    s().completeQuest(daily)
    expect(bossProgress(s().bosses[once], s()).current).toBe(0)
    const o = s().addQuest({ title: 'O', skillIds: [], difficulty: 'easy', recurrence: 'once', tier: 'side' })
    s().completeQuest(o)
    expect(bossProgress(s().bosses[once], s()).defeated).toBe(true)
  })

  it('a new boss ignores completions from before it began', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'Old', skillIds: [skill], difficulty: 'easy', recurrence: 'once', tier: 'side' })
    s().completeQuest(q)
    vi.setSystemTime(new Date(2026, 2, 10, 13, 0, 0))
    const b = s().addBoss({ name: 'N', description: '', art: 'shade', color: '#E56BFF', objective: { type: 'completions', target: 1 }, xpReward: 20 })
    expect(bossProgress(s().bosses[b], s()).current).toBe(0)
  })
})

describe('challenge codes', () => {
  it('round-trip challenge and result, results are never verified', () => {
    setup()
    const id = s().addChallenge({ title: 'Ten sessions ✓', skillName: 'Revision', target: 10, days: 7 })
    const c = s().challenges[id]
    const code = codeTransport.encodeChallenge(c)
    expect(code.startsWith('LU1.')).toBe(true)
    const d = codeTransport.decodeChallenge(extractCode(`see https://x.test/#/c/${code} ok`))!
    expect(d.title).toBe('Ten sessions ✓')
    expect(d.target).toBe(10)
    const r = codeTransport.decodeResult(codeTransport.encodeResult(c, 'Sam', 6, 300))!
    expect(r.completions).toBe(6)
    expect(codeTransport.verified).toBe(false)
    s().addChallengeResult(id, { name: 'Sam', completions: 6, target: 10, xp: 300 })
    expect(s().challenges[id].results[0].verified).toBe(false)
  })

  it('rejects junk and clamps hostile values', () => {
    expect(codeTransport.decodeChallenge('LU1.@@@')).toBeNull()
    expect(codeTransport.decodeChallenge('hello')).toBeNull()
    expect(codeTransport.decodeResult('LU1.abc')).toBeNull()
    const evil = 'LU1.' + btoa(JSON.stringify({ i: 'x', t: 'A'.repeat(500), s: 'S', n: 9e9, d: -5, c: 'C' })).replace(/=+$/, '')
    const d = codeTransport.decodeChallenge(evil)!
    expect(d.title.length).toBe(60)
    expect(d.target).toBe(999)
    expect(d.days).toBe(1)
  })

  it('accepting twice does not duplicate; progress counts only completions in the window', () => {
    const { skill } = setup()
    const shared = { id: 'abc', title: 'T', skillName: 'Revision', target: 2, days: 3, creator: 'Sam' }
    expect(s().acceptChallenge(shared, skill)).toBe('abc')
    expect(s().acceptChallenge(shared, skill)).toBeNull()
    const q = s().addQuest({ title: 'Q', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    s().completeQuest(q)
    const p = challengeProgress(s().challenges.abc, s().completions, '2026-03-10')
    expect(p.completions).toBe(1)
    expect(p.status).toBe('active')
  })
})

describe('migration from V1 saves', () => {
  it('keeps every V1 field and adds V2 defaults', () => {
    const v1 = {
      schemaVersion: 1,
      profile: { id: 'p', name: 'Old', avatarIcon: 'Sword', avatarColor: '#7C5CFF', createdAt: '2026-01-01T00:00:00.000Z', settings: { weekStartsOn: 1, haptics: true, reducedMotion: 'system' } },
      skills: { a: { id: 'a', name: 'Arabic', icon: 'Languages', color: '#F5B83D', category: 'Personal', archived: false, createdAt: '2026-01-01T00:00:00.000Z', order: 0 } },
      quests: {}, completions: [], seenMilestones: ['first-quest'],
    }
    const m = migrate(v1)
    expect(m.profile?.name).toBe('Old')
    expect(Object.keys(m.skills)).toEqual(['a'])
    expect(m.seenMilestones).toEqual(['first-quest'])
    expect(m.bosses).toEqual({})
    expect(m.challenges).toEqual({})
    expect(m.cosmetics).toMatchObject({ theme: 'aurora', nova: 'aurora' })
    expect(m.plusDemo).toBe(false)
    expect(m.schemaVersion).toBe(3)
  })
})

describe('showcase mode isolation', () => {
  it('never writes to storage and restores the real profile exactly', async () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'Real', skillIds: [skill], difficulty: 'easy', recurrence: 'once', tier: 'side' })
    s().completeQuest(q)
    await vi.advanceTimersByTimeAsync(500)
    const saved = mem.get('levelup.state.v1')
    expect(saved).toBeTruthy()

    s().enterShowcase()
    expect(s().mode).toBe('showcase')
    expect(s().profile?.name).toBe('Sample Hero')
    const sq = Object.values(s().quests).find((x) => x.recurrence === 'daily')!
    s().completeQuest(sq.id)
    s().addSkill({ name: 'Demo only', icon: 'Star', color: '#fff' })
    expect(() => s().importJson('{}')).toThrow()
    await vi.advanceTimersByTimeAsync(1000)
    expect(mem.get('levelup.state.v1')).toBe(saved)

    s().exitShowcase()
    expect(s().mode).toBe('real')
    expect(s().profile?.name).toBe('Tester')
    expect(Object.values(s().skills).map((x) => x.name)).toEqual(['Revision'])
    expect(s().completions).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(JSON.parse(mem.get('levelup.state.v1')!).completions).toHaveLength(1)
  })

  it('sample state has realistic content and an unfinished boss', () => {
    setup()
    s().enterShowcase()
    expect(Object.keys(s().skills).length).toBeGreaterThanOrEqual(5)
    expect(s().completions.length).toBeGreaterThan(30)
    const titan = s().bosses.titan
    const p = bossProgress(titan, s())
    expect(p.defeated).toBe(false)
    expect(p.remaining).toBe(1)
    s().exitShowcase()
  })
})
