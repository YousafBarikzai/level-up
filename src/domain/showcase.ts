import type { Boss, Challenge, Completion, GameState, Quest, Skill } from './types'
import { addDays, toLocalDate } from './dates'
import { baseXp, awardedXp } from './xp'
import { levelFromXp } from './levels'
import { skillXpMap } from './progress'
import { SKILL_MILESTONES, badgeId } from './skillpath'
import { unlockedMilestones } from './milestones'
import { defaultCosmetics, defaultSettings } from '../store/migrations'

/**
 * Isolated, in-memory sample account for demos. It is never written to storage and is
 * built relative to "today" so streaks and recurrence behave realistically.
 */
export function buildShowcaseState(now = new Date()): GameState {
  const today = toLocalDate(now)
  const at = (offset: number, hour: number, min = 10) => {
    const d = new Date(now); d.setDate(d.getDate() - offset); d.setHours(hour, min, 0, 0); return d
  }
  const created = at(40, 9).toISOString()
  const sk = (id: string, name: string, icon: string, color: string, category: string, order: number): Skill =>
    ({ id, name, icon, color, category, archived: false, createdAt: created, order })
  const skills: Record<string, Skill> = {
    rev: sk('rev', 'Academic Revision', 'GraduationCap', '#6D7CFF', 'Learning', 0),
    qur: sk('qur', 'Quran Memorisation', 'BookMarked', '#19D9A2', 'Faith', 1),
    ara: sk('ara', 'Arabic', 'Languages', '#F5B83D', 'Learning', 2),
    fut: sk('fut', 'Football', 'Goal', '#9BD94A', 'Sport', 3),
    cal: sk('cal', 'Calisthenics', 'Dumbbell', '#FF8A4C', 'Fitness', 4),
    spk: sk('spk', 'Confidence & Speaking', 'Mic', '#E56BFF', 'Personal', 5),
  }
  const q = (id: string, title: string, skillIds: string[], difficulty: Quest['difficulty'], recurrence: Quest['recurrence'], tier: Quest['tier'] = 'side'): Quest =>
    ({ id, title, skillIds, difficulty, recurrence, tier, archived: false, createdAt: created })
  const quests: Record<string, Quest> = {
    qRev: q('qRev', 'Past-paper revision block', ['rev'], 'medium', 'daily', 'main'),
    qQur: q('qQur', 'Memorise 3 ayat', ['qur'], 'medium', 'daily', 'main'),
    qAra: q('qAra', 'Learn 5 Arabic words', ['ara'], 'easy', 'daily'),
    qCal: q('qCal', 'Push-up and pull-up session', ['cal'], 'medium', 'daily'),
    qFut: q('qFut', 'Ball-control drills', ['fut'], 'medium', 'weekly'),
    qSpk: q('qSpk', 'Give a 2-minute talk', ['spk'], 'hard', 'weekly'),
    qOne1: q('qOne1', 'Book the driving theory test', [], 'easy', 'once'),
    qOne2: q('qOne2', 'Sort out my desk', ['rev'], 'trivial', 'once'),
    qOne3: q('qOne3', 'Email my tutor', [], 'trivial', 'once'),
    qOne4: q('qOne4', 'Write the personal statement draft', ['rev'], 'hard', 'once', 'main'),
    qOne5: q('qOne5', 'Renew library card', [], 'trivial', 'once'),
    qOne6: q('qOne6', 'Plan the revision timetable', ['rev'], 'easy', 'once'),
  }

  // deterministic pseudo-random so the sample is stable per day
  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

  const completions: Completion[] = []
  let n = 0
  const add = (offset: number, hour: number, qid: string, streakDay: number) => {
    const quest = quests[qid]; const d = at(offset, hour, Math.floor(rnd() * 50) + 5)
    const base = baseXp(quest)
    completions.push({
      id: `s${++n}`, questId: qid, questTitle: quest.title, skillIds: quest.skillIds, baseXp: base,
      xp: awardedXp(base, Math.min(streakDay, 15)), completedAt: d.toISOString(), date: toLocalDate(d), rec: quest.recurrence,
    })
  }
  // 40 days of history; a clean 12-day streak ending yesterday
  for (let off = 40; off >= 1; off--) {
    const streakDay = off <= 12 ? 13 - off : 0
    const active = off <= 12 || rnd() > 0.45
    if (!active) continue
    // Revision is kept sparse so the boss fight (below) is at 4/5
    if (off > 6 && rnd() > 0.4) add(off, 17, 'qRev', streakDay)
    if (rnd() > 0.2) add(off, 6, 'qQur', streakDay)
    if (rnd() > 0.3) add(off, 8, 'qAra', streakDay)
    if (off % 2 === 1 && rnd() > 0.2) add(off, 18, 'qCal', streakDay)
    if (off % 7 === 3) add(off, 16, 'qFut', streakDay)
    if (off % 7 === 5) add(off, 19, 'qSpk', streakDay)
  }
  // exactly 4 revision sessions after the Titan appeared (6 days ago)
  for (const off of [5, 4, 3, 1]) add(off, 17, 'qRev', 13 - off)
  // 3 one-off tasks finished after The Procrastinator appeared (14 days ago)
  add(11, 15, 'qOne1', 0); add(8, 12, 'qOne3', 0); add(2, 13, 'qOne5', 3)
  completions.sort((a, b) => a.completedAt.localeCompare(b.completedAt))
  // the Revision quest is still open today so completing it lands the killing blow
  const stillOpen = completions.filter((c) => !(c.questId === 'qRev' && c.date === today))
  completions.length = 0; completions.push(...stillOpen)

  const boss = (b: Omit<Boss, 'createdAt'>): Boss => ({ ...b, createdAt: created })
  const bosses: Record<string, Boss> = {
    titan: boss({ id: 'titan', name: 'Revision Titan', art: 'titan', color: '#6D7CFF', template: 'revision-titan',
      description: 'A towering heap of unread notes. Wear it down with five focused study sessions.',
      objective: { type: 'completions', target: 5, skillId: 'rev' }, xpReward: 150, startedAt: at(6, 0).toISOString() }),
    sloth: boss({ id: 'sloth', name: 'The Procrastinator', art: 'sloth', color: '#FF8A4C', template: 'procrastinator',
      description: 'Always “later”. Finish five outstanding one-off tasks to catch up with yourself.',
      objective: { type: 'oneoff', target: 5 }, xpReward: 120, startedAt: at(14, 0).toISOString() }),
    guardian: boss({ id: 'guardian', name: 'Consistency Guardian', art: 'guardian', color: '#19D9A2', template: 'consistency-guardian',
      description: 'Guards the gate of habit. Only a seven-day streak will open it.',
      objective: { type: 'streak', target: 7 }, xpReward: 200, startedAt: at(12, 0).toISOString() }),
  }

  const challenge: Challenge = {
    id: 'showcase-challenge', title: 'Mock-exam marathon', skillName: 'Academic Revision', skillId: 'rev', target: 10, days: 14,
    creator: 'Sample Hero', role: 'host', startedAt: at(6, 9).toISOString(), createdAt: at(6, 9).toISOString(), transport: 'code',
    results: [{ id: 'r1', name: 'Sample friend (demo)', completions: 7, target: 10, xp: 410, reportedAt: at(1, 20).toISOString(), verified: false }],
  }

  const state: GameState = {
    schemaVersion: 2,
    profile: {
      id: 'showcase', name: 'Sample Hero', avatarIcon: 'Rocket', avatarColor: '#19D9A2',
      createdAt: created, settings: { ...defaultSettings, reducedMotion: 'system' },
    },
    skills, quests, completions, bosses, challenges: { [challenge.id]: challenge },
    cosmetics: { ...defaultCosmetics }, plusDemo: false, seenMilestones: [], seenBadges: [],
  }
  // mark everything already earned as seen so only live demo actions animate
  state.seenMilestones = unlockedMilestones(state)
  const xp = skillXpMap(completions)
  for (const id of Object.keys(skills)) {
    const lvl = levelFromXp(xp[id] ?? 0).level
    for (const m of SKILL_MILESTONES) if (lvl >= m.level) state.seenBadges.push(badgeId(id, m.level))
  }
  void addDays
  return state
}
