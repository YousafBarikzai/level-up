import { describe, expect, it } from 'vitest'
import { CATEGORIES, LIBRARY, categoryFor, searchLibrary } from './library'

describe('quest library', () => {
  it('holds at least 150 complete, unique templates across 12 categories', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(150)
    expect(new Set(LIBRARY.map((t) => t.id)).size).toBe(LIBRARY.length)
    expect(CATEGORIES).toHaveLength(12)
    for (const c of CATEGORIES) expect(LIBRARY.filter((t) => t.cat === c.key).length).toBeGreaterThanOrEqual(10)
    for (const t of LIBRARY) {
      expect(t.title.length).toBeGreaterThan(5)
      expect(t.title.length).toBeLessThanOrEqual(80)
      expect(t.minutes).toBeGreaterThan(0)
      expect(t.xp).toBeGreaterThan(0)
      expect(['daily', 'weekly', 'once']).toContain(t.recurrence)
      expect(t.tip.length).toBeGreaterThan(5)
    }
  })
  it.each([
    ['quran', 'quran'], ['tajweed', 'quran'], ['past paper', 'study'], ['flashcards', 'study'], ['keepy uppies', 'football'],
    ['dribbling', 'football'], ['programming problem', 'coding'], ['memorising ayahs', 'quran'], ['recipes', 'cooking'],
  ])('search "%s" puts %s first', (q, cat) => {
    expect(searchLibrary(q)[0]?.cat).toBe(cat)
  })
  it('filters combine and nonsense finds nothing', () => {
    expect(searchLibrary('', { cat: 'coding', maxMinutes: 15 }).every((t) => t.cat === 'coding' && t.minutes <= 15)).toBe(true)
    expect(searchLibrary('zzqx')).toHaveLength(0)
  })
  it('maps free-text skill names to categories', () => {
    expect(categoryFor('Academic Revision')).toBe('study')
    expect(categoryFor('Quran Memorisation')).toBe('quran')
    expect(categoryFor('Calisthenics')).toBe('fitness')
    expect(categoryFor('Arabic')).toBe('languages')
    expect(categoryFor('Confidence & Speaking')).toBe('confidence')
    expect(categoryFor('Personal Habits')).toBe('organise')
  })
})
