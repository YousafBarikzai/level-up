import { describe, expect, it } from 'vitest'
import { levelFromXp, xpForLevel, xpToReach, rankForLevel } from './levels'
import { awardedXp, baseXp, streakMultiplier } from './xp'
import { questStatus, isOverdue } from './quests'
import { currentStreak, longestStreak, streakIfCompletedToday } from './streaks'
import { addDays, weekStart } from './dates'
import { playerXp, skillXpMap } from './progress'
import type { Completion, Quest } from './types'

const comp = (date: string, over: Partial<Completion> = {}): Completion => ({
  id: Math.random().toString(36), questId: 'q1', questTitle: 'Q', skillIds: ['s1'],
  xp: 50, baseXp: 50, completedAt: date + 'T10:00:00', date, ...over,
})
const quest = (over: Partial<Quest> = {}): Quest => ({
  id: 'q1', title: 'Q', skillIds: ['s1'], difficulty: 'medium', recurrence: 'daily', tier: 'side',
  archived: false, createdAt: '2026-01-01', ...over,
})

describe('levels', () => {
  it('curve values', () => {
    expect(xpForLevel(1)).toBe(100)
    expect(xpForLevel(5)).toBe(1118)
    expect(xpForLevel(10)).toBe(3162)
  })
  it('boundaries 99/100/101', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(99).level).toBe(1)
    expect(levelFromXp(100).level).toBe(2)
    expect(levelFromXp(101).level).toBe(2)
    expect(levelFromXp(101).xpIntoLevel).toBe(1)
  })
  it('exact threshold of next level', () => {
    const t = xpToReach(5)
    expect(levelFromXp(t - 1).level).toBe(4)
    expect(levelFromXp(t).level).toBe(5)
    expect(levelFromXp(t).xpIntoLevel).toBe(0)
  })
  it('remaining + progress', () => {
    const i = levelFromXp(150)
    expect(i.xpRemaining).toBe(xpForLevel(2) - 50)
    expect(i.progress).toBeCloseTo(50 / xpForLevel(2))
  })
  it('ranks', () => {
    expect(rankForLevel(1)).toBe('Novice')
    expect(rankForLevel(5)).toBe('Apprentice')
    expect(rankForLevel(10)).toBe('Challenger')
    expect(rankForLevel(120)).toBe('Ascendant')
  })
})

describe('xp', () => {
  it('base xp & custom override', () => {
    expect(baseXp({ difficulty: 'easy' })).toBe(25)
    expect(baseXp({ difficulty: 'epic' })).toBe(250)
    expect(baseXp({ difficulty: 'easy', customXp: 77 })).toBe(77)
  })
  it('streak bonus 2%/day capped 30%', () => {
    expect(streakMultiplier(0)).toBe(1)
    expect(streakMultiplier(5)).toBeCloseTo(1.1)
    expect(streakMultiplier(15)).toBeCloseTo(1.3)
    expect(streakMultiplier(100)).toBeCloseTo(1.3)
    expect(awardedXp(100, 15)).toBe(130)
  })
  it('player gets xp once; each skill gets full xp', () => {
    const cs = [comp('2026-03-01', { skillIds: ['a', 'b'], xp: 50 })]
    expect(playerXp(cs)).toBe(50)
    expect(skillXpMap(cs)).toEqual({ a: 50, b: 50 })
  })
})

describe('quest recurrence', () => {
  it('once', () => {
    expect(questStatus(quest({ recurrence: 'once' }), [], '2026-03-04', 1)).toBe('available')
    expect(questStatus(quest({ recurrence: 'once' }), [comp('2026-01-01')], '2026-03-04', 1)).toBe('done')
  })
  it('daily resets at midnight', () => {
    const q = quest()
    expect(questStatus(q, [comp('2026-03-04')], '2026-03-04', 1)).toBe('done')
    expect(questStatus(q, [comp('2026-03-04')], '2026-03-05', 1)).toBe('available')
  })
  it('weekly respects week start', () => {
    const q = quest({ recurrence: 'weekly' })
    // 2026-03-04 is a Wednesday. Week (Mon start) = 02-Mar..08-Mar
    expect(weekStart('2026-03-04', 1)).toBe('2026-03-02')
    expect(weekStart('2026-03-04', 0)).toBe('2026-03-01')
    expect(questStatus(q, [comp('2026-03-02')], '2026-03-08', 1)).toBe('done') // Sun, same Mon-week
    expect(questStatus(q, [comp('2026-03-02')], '2026-03-09', 1)).toBe('available') // next Mon
    // Sunday start: Sun 03-08 begins a new week
    expect(questStatus(q, [comp('2026-03-07')], '2026-03-08', 0)).toBe('available')
    expect(questStatus(q, [comp('2026-03-07')], '2026-03-08', 1)).toBe('done')
  })
  it('overdue', () => {
    const q = quest({ recurrence: 'once', dueDate: '2026-03-01' })
    expect(isOverdue(q, 'available', '2026-03-04')).toBe(true)
    expect(isOverdue(q, 'done', '2026-03-04')).toBe(false)
  })
})

describe('streaks', () => {
  const t = '2026-03-10'
  it('counts consecutive days incl. today', () => {
    const cs = [comp('2026-03-10'), comp('2026-03-09'), comp('2026-03-08')]
    expect(currentStreak(cs, t)).toBe(3)
  })
  it('today pending keeps streak alive', () => {
    expect(currentStreak([comp('2026-03-09'), comp('2026-03-08')], t)).toBe(2)
  })
  it('gap breaks streak', () => {
    expect(currentStreak([comp('2026-03-08')], t)).toBe(0)
    expect(currentStreak([comp('2026-03-10'), comp('2026-03-08')], t)).toBe(1)
  })
  it('longest', () => {
    const cs = ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-05', '2026-03-06'].map((d) => comp(d))
    expect(longestStreak(cs)).toBe(3)
  })
  it('streak if completed today', () => {
    expect(streakIfCompletedToday([comp('2026-03-09')], t)).toBe(2)
    expect(streakIfCompletedToday([comp('2026-03-10'), comp('2026-03-09')], t)).toBe(2)
    expect(streakIfCompletedToday([], t)).toBe(1)
  })
  it('across month boundary', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(currentStreak([comp('2026-03-01'), comp('2026-02-28')], '2026-03-01')).toBe(2)
  })
})
