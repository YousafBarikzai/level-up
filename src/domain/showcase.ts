import type { Boss, Campaign, Challenge, Completion, Difficulty, GameState, Quest, Recurrence, Skill } from './types'
import { addDays, toLocalDate } from './dates'
import { awardedXp, baseXp, DIFFICULTY_XP } from './xp'
import { unlockedMilestones } from './milestones'
import { skillXpMap } from './progress'
import { levelFromXp } from './levels'
import { SKILL_MILESTONES, badgeId } from './skillpath'
import { defaultCosmetics, defaultSettings, odysseyDefaults, SCHEMA_VERSION } from '../store/migrations'
import { CAMPAIGN_TEMPLATES, stepKey } from './campaigns'
import { BOSS_TEMPLATES } from './bosses'
import { defaultTree, treeViews } from './trees'
import { buildMissions, syncClaims } from './missions'
import { earnedItemIds, itemById } from './items'
import { DEFAULT_SHIP, systemByKey } from './ship'
import { coinBalance } from './coins'

/** Sample player for demos. Lives in memory only and is always labelled as sample data. */
export function buildShowcaseState(now = new Date()): GameState {
  const today = toLocalDate(now)
  const at = (daysAgo: number, h: number, m = 0) => { const d = new Date(now); d.setDate(d.getDate() - daysAgo); d.setHours(h, m, 0, 0); return d }
  const created = at(215, 9).toISOString()

  const skill = (id: string, name: string, icon: string, color: string, category: string, order: number): Skill =>
    ({ id, name, icon, color, category, archived: false, createdAt: created, order })
  const skills: Record<string, Skill> = {
    rev: skill('rev', 'Academic Revision', 'GraduationCap', '#6D7CFF', 'Learning', 0),
    qur: skill('qur', 'Quran Memorisation', 'BookMarked', '#19D9A2', 'Faith', 1),
    ara: skill('ara', 'Arabic', 'Languages', '#F5B83D', 'Learning', 2),
    cal: skill('cal', 'Calisthenics', 'Dumbbell', '#FF8A4C', 'Fitness', 3),
    fut: skill('fut', 'Football', 'Goal', '#9BD94A', 'Sport', 4),
    spk: skill('spk', 'Confidence & Speaking', 'Mic', '#E56BFF', 'Personal', 5),
  }
  const q = (id: string, title: string, skillIds: string[], difficulty: Difficulty, recurrence: Recurrence, tier: Quest['tier'] = 'side', customXp?: number): Quest =>
    ({ id, title, skillIds, difficulty, recurrence, tier, customXp, archived: false, createdAt: created })
  const quests: Record<string, Quest> = {
    qRev: q('qRev', 'Revise for 45 minutes', ['rev'], 'medium', 'daily', 'main'),
    qQur: q('qQur', 'Memorise a few ayat', ['qur'], 'medium', 'daily'),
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
  const log = (offset: number, hour: number, questId: string, title: string, skillIds: string[], base: number, streakDay: number, rec?: Recurrence) => {
    const d = at(offset, hour, Math.floor(rnd() * 50) + 5)
    completions.push({ id: `s${++n}`, questId, questTitle: title, skillIds, baseXp: base, xp: awardedXp(base, Math.min(streakDay, 15)), completedAt: d.toISOString(), date: toLocalDate(d), rec })
  }
  const add = (offset: number, hour: number, qid: string, streakDay: number) => {
    const quest = quests[qid]
    log(offset, hour, qid, quest.title, quest.skillIds, baseXp(quest), streakDay, quest.recurrence)
  }

  // the long road: older weeks with bigger sessions, a clean 12-day streak at the end
  const big: [string, string, string, number][] = [
    ['old1', 'Timed past paper', 'rev', 250], ['old2', 'Revise a full juz', 'qur', 250], ['old3', 'Full-body workout', 'cal', 100],
    ['old4', 'Play a match', 'fut', 100], ['old5', 'Present to the class', 'spk', 250], ['old6', 'Hold an Arabic conversation', 'ara', 100],
  ]
  for (let off = 210; off >= 13; off--) {
    if (off % 9 === 4 && rnd() > 0.35) continue
    if (off > 7) add(off, 17, 'qRev', 6)
    add(off, 6, 'qQur', 6)
    if (rnd() > 0.35) add(off, 8, 'qAra', 6)
    if (rnd() > 0.45) add(off, 18, 'qCal', 6)
    if (off % 7 === 3) add(off, 16, 'qFut', 6)
    if (off % 7 === 5) add(off, 19, 'qSpk', 6)
    const b = big[off % big.length]
    if (off > 14) log(off, 15, b[0], b[1], [b[2]], b[3], 6)
  }
  for (let off = 12; off >= 1; off--) {
    const streakDay = 13 - off
    if (off > 6 && rnd() > 0.4) add(off, 17, 'qRev', streakDay)
    if (rnd() > 0.2 || off === 6 || off === 2) add(off, 6, 'qQur', streakDay)
    if (rnd() > 0.3) add(off, 8, 'qAra', streakDay)
    if (off % 2 === 1 && rnd() > 0.2) add(off, 18, 'qCal', streakDay)
    if (off % 7 === 3) add(off, 16, 'qFut', streakDay)
    if (off % 7 === 5) add(off, 19, 'qSpk', streakDay)
  }
  // exactly 4 revision sessions after the Titan appeared (6 days ago), so today's session lands the final blow
  for (const off of [5, 4, 3, 1]) add(off, 17, 'qRev', 13 - off)
  // 3 one-off tasks finished after The Procrastinator appeared (14 days ago)
  add(11, 15, 'qOne1', 0); add(8, 12, 'qOne3', 0); add(2, 13, 'qOne5', 3)

  // campaigns: one finished, one a single session away from its next chapter
  const campaign = (id: string, key: string, skillId: string, startDay: number): Campaign => {
    const t = CAMPAIGN_TEMPLATES.find((x) => x.key === key)!
    return { id, title: t.title, description: t.description, icon: t.icon, color: t.color, skillId, template: key, createdAt: at(startDay, 9).toISOString(), steps: t.steps.map((s, i) => ({ ...s, id: `s${i}` })) }
  }
  const surah = campaign('cSurah', 'surah', 'qur', 90)
  const gcse = campaign('cGcse', 'gcse-9', 'rev', 60)
  let day = 88
  for (const s of surah.steps) for (let i = 0; i < s.target; i++) log(Math.max(14, day--), 20, stepKey(surah.id, s.id), s.title, ['qur'], DIFFICULTY_XP[s.difficulty], 5)
  day = 58
  gcse.steps.slice(0, 5).forEach((s, si) => { for (let i = 0; i < s.target - (si === 4 ? 1 : 0); i++) log(Math.max(8, day -= 2), 16, stepKey(gcse.id, s.id), s.title, ['rev'], DIFFICULTY_XP[s.difficulty], 5) })
  completions.sort((a, b) => a.completedAt.localeCompare(b.completedAt))

  const boss = (id: string, key: string, startDay: number, more: Partial<Boss> = {}): Boss => {
    const t = BOSS_TEMPLATES.find((x) => x.key === key)!
    return { id, name: t.name, description: t.description, art: t.art, color: t.color, objective: t.objective, xpReward: t.xpReward, template: key, startedAt: at(startDay, 0).toISOString(), createdAt: created, ...more }
  }
  const bosses: Record<string, Boss> = {
    titan: boss('titan', 'revision-titan', 6, { objective: { type: 'completions', target: 5, skillId: 'rev' }, phases: 2 }),
    sloth: boss('sloth', 'procrastinator', 14),
    guardian: boss('guardian', 'consistency-guardian', 12),
    hydra: boss('hydra', 'distraction-hydra', 60, { difficulty: 'hard', phases: 3 }),
    golem: boss('golem', 'comfort-golem', 80, { objective: { type: 'completions', target: 8, skillId: 'cal' } }),
    wyrm: boss('wyrm', 'chaos-wyrm', 110, { difficulty: 'legend', phases: 4 }),
  }

  const challenge: Challenge = {
    id: 'showcase-challenge', title: 'Mock-exam marathon', skillName: 'Academic Revision', skillId: 'rev', target: 10, days: 14,
    creator: 'Sample Hero', role: 'host', startedAt: at(6, 9).toISOString(), createdAt: at(6, 9).toISOString(), transport: 'code', mode: 'versus',
    results: [{ id: 'r1', name: 'Sample friend (demo)', completions: 7, target: 10, xp: 410, reportedAt: at(1, 20).toISOString(), verified: false }],
  }

  const state: GameState = {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      id: 'showcase', name: 'Sample Hero', avatarIcon: 'Rocket', avatarColor: '#19D9A2',
      createdAt: created, settings: { ...defaultSettings, reducedMotion: 'system' },
    },
    skills, quests, completions, bosses, challenges: { [challenge.id]: challenge },
    cosmetics: { ...defaultCosmetics }, plusDemo: false, seenMilestones: [], seenBadges: [],
    ...odysseyDefaults(),
    campaigns: { [surah.id]: surah, [gcse.id]: gcse },
    restDays: [addDays(today, -20), addDays(today, -31)],
    mapAt: 'ridge',
    // the engine is one mark short of the outer worlds, with the coins for it in hand: the tour buys it
    ship: { ...DEFAULT_SHIP, name: 'Starling', engine: 3, wings: 3, shield: 3, cockpit: 3 },
    discovered: ['camp', 'woods', 'scholars', 'bloom', 'ridge', 'relay', 'harbour', 'veil'],
    goals: { dailyQuests: 4, weeklyDays: 5, weeklyXp: 1200 },
  }
  // skill trees grown as far as the sample history allows; the revision tree keeps one node waiting for a tap
  for (const s of Object.values(skills)) {
    const tree = defaultTree(s)
    for (let pass = 0; pass < 5; pass++) {
      for (const v of treeViews(tree, s.id, completions)) {
        if (v.state === 'ready' && v.y < 3) tree.unlocked[v.id] = at(100 - v.y * 20, 18).toISOString()
      }
    }
    state.trees[s.id] = tree
  }
  for (const id of ['head:stargazer', 'neck:scarf', 'back:cape', 'fx:fireflies', 'xpbar:stars', 'celebrate:meteors', 'form:drake', 'nova:rose']) {
    const u = itemById.get(id)!.unlock
    state.purchases.push({ item: id, coins: u.kind === 'shop' ? u.coins : 0, at: at(30, 12).toISOString() })
    state.unlocked.push(id)
  }
  state.unlocked = [...new Set([...state.unlocked, ...earnedItemIds(state)])]
  // seven months of coins have mostly been spent, so the prices in the demo mean something
  for (const [k, m] of [['engine', 3], ['wings', 3], ['shield', 3], ['cockpit', 3]] as const) for (let i = 1; i < m; i++) state.purchases.push({ item: `${k}-mark:${i + 1}`, coins: systemByKey[k].cost[i], at: at(40, 12).toISOString() })
  state.cosmetics = {
    ...state.cosmetics, head: 'aegis', back: 'crystal', fx: 'moons', neck: 'aurora', frame: 'laurel', plate: 'aurora', bg: 'scholars',
    title: 'Boss Breaker', emblem: 'Shield', xpbar: 'stars', celebrate: 'meteors',
  }
  state.missions = buildMissions(state, today)
  state.claims = syncClaims(state, today)
  const spare = coinBalance(state) - 540
  if (spare > 0) state.purchases.push({ item: 'sample:earlier-spending', coins: spare, at: at(35, 12).toISOString() })
  // mark everything already earned as seen so only live demo actions animate
  state.seenMilestones = unlockedMilestones(state)
  const xp = skillXpMap(completions)
  for (const id of Object.keys(skills)) {
    const lvl = levelFromXp(xp[id] ?? 0).level
    for (const m of SKILL_MILESTONES) if (lvl >= m.level) state.seenBadges.push(badgeId(id, m.level))
  }
  return state
}
