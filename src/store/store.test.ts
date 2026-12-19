import { beforeEach, describe, expect, it, vi } from 'vitest'

// minimal localStorage for the node test environment
const mem = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
})

const { useGameStore } = await import('./useGameStore')
const { migrate, emptyState } = await import('./migrations')

const s = () => useGameStore.getState()
function setup() {
  s().resetAll()
  s().createProfile('Tester', 'Sword', '#7C5CFF')
  const skill = s().addSkill({ name: 'Arabic', icon: 'Languages', color: '#F5B83D' })
  const skill2 = s().addSkill({ name: 'Habits', icon: 'ListChecks', color: '#22CDC0' })
  return { skill, skill2 }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  mem.clear()
})

describe('quest completion flow', () => {
  it('awards XP once to player and fully to each skill, with day-1 streak bonus', () => {
    const { skill, skill2 } = setup()
    const q = s().addQuest({ title: 'Words', skillIds: [skill, skill2], difficulty: 'medium', recurrence: 'daily', tier: 'side' })
    const r = s().completeQuest(q)!
    expect(r.completion.baseXp).toBe(50)
    expect(r.completion.xp).toBe(51) // +2% (streak 1)
    expect(r.completion.skillIds).toEqual([skill, skill2])
    expect(r.streak).toBe(1)
  })

  it('cannot complete a daily quest twice on the same day; undo makes it available again', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'Words', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    const first = s().completeQuest(q)!
    expect(s().completeQuest(q)).toBeNull()
    s().undoCompletion(first.completion.id)
    expect(s().completions).toHaveLength(0)
    expect(s().completeQuest(q)).not.toBeNull()
  })

  it('daily quest becomes available the next day and streak bonus grows', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'Words', skillIds: [skill], difficulty: 'hard', recurrence: 'daily', tier: 'side' })
    s().completeQuest(q)
    vi.setSystemTime(new Date(2026, 2, 11, 0, 5))
    const r = s().completeQuest(q)!
    expect(r.streak).toBe(2)
    expect(r.completion.xp).toBe(104) // 100 * 1.04
    vi.setSystemTime(new Date(2026, 2, 13, 9, 0)) // skipped a day
    expect(s().completeQuest(q)!.streak).toBe(1)
  })

  it('weekly quest: once per week', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'Match', skillIds: [skill], difficulty: 'medium', recurrence: 'weekly', tier: 'side' })
    expect(s().completeQuest(q)).not.toBeNull() // Tue 10 Mar
    vi.setSystemTime(new Date(2026, 2, 15, 20, 0)) // Sun 15 Mar, same Mon-week
    expect(s().completeQuest(q)).toBeNull()
    vi.setSystemTime(new Date(2026, 2, 16, 8, 0)) // Mon 16 Mar
    expect(s().completeQuest(q)).not.toBeNull()
  })

  it('reports player and skill level-ups (player first data), and milestones', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'Boss', skillIds: [skill], difficulty: 'epic', recurrence: 'once', tier: 'main', customXp: 400 })
    const r = s().completeQuest(q)!
    expect(r.completion.xp).toBe(408)
    const kinds = r.levelUps.map((l) => l.kind).sort()
    expect(kinds).toEqual(['player', 'skill'])
    expect(r.levelUps.find((l) => l.kind === 'player')).toMatchObject({ from: 1, to: 3 })
    expect(r.newMilestones).toContain('first-quest')
    // one-off cannot repeat
    expect(s().completeQuest(q)).toBeNull()
  })

  it('milestone is announced only once, even after undo and redo', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'A', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    const r1 = s().completeQuest(q)!
    expect(r1.newMilestones).toContain('first-quest')
    s().undoCompletion(r1.completion.id)
    expect(s().completeQuest(q)!.newMilestones).not.toContain('first-quest')
  })
})

describe('data management', () => {
  it('deleting a skill unlinks quests but keeps history snapshot', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'A', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    s().completeQuest(q)
    s().deleteSkill(skill)
    expect(s().quests[q].skillIds).toEqual([])
    expect(s().completions[0].questTitle).toBe('A')
  })

  it('deleting a quest keeps its completions', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'A', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    s().completeQuest(q)
    s().deleteQuest(q)
    expect(s().completions).toHaveLength(1)
  })

  it('persists automatically and survives a reload (export/import round trip)', () => {
    const { skill } = setup()
    const q = s().addQuest({ title: 'A', skillIds: [skill], difficulty: 'easy', recurrence: 'daily', tier: 'side' })
    s().completeQuest(q)
    vi.advanceTimersByTime(400)
    const saved = JSON.parse(mem.get('levelup.state.v1')!)
    expect(saved.completions).toHaveLength(1)
    const json = s().exportJson()
    s().resetAll()
    expect(s().profile).toBeNull()
    s().importJson(json)
    expect(s().completions).toHaveLength(1)
    expect(s().profile?.name).toBe('Tester')
    expect(Object.keys(s().skills)).toHaveLength(2)
  })

  it('rejects invalid or newer-version backups without touching state', () => {
    setup()
    expect(() => s().importJson('not json')).toThrow()
    expect(() => s().importJson(JSON.stringify({ hello: 'world' }))).toThrow()
    expect(() => s().importJson(JSON.stringify({ ...emptyState(), schemaVersion: 99 }))).toThrow(/newer/)
    expect(s().profile?.name).toBe('Tester')
  })

  it('migrate fills in missing settings', () => {
    const m = migrate({ schemaVersion: 1, profile: { id: 'x', name: 'N', settings: {} }, skills: {}, quests: {}, completions: [] })
    expect(m.profile?.settings.weekStartsOn).toBe(1)
    expect(m.seenMilestones).toEqual([])
  })
})
