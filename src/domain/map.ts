import type { Completion, Difficulty, GameState } from './types'
import { categoryFor, templateById, type CategoryKey } from './library'
import { levelFromXp } from './levels'
import { totalXp } from './progress'
import { longestStreak } from './streaks'
import { defeatedBossIds } from './bosses'
import { completedCampaignIds } from './campaigns'
import { treeUnlockCount } from './trees'
import { MARK, systemValue } from './ship'

export type PlaceKind = 'moon' | 'planet' | 'station' | 'asteroids' | 'nebula' | 'star' | 'mystery'
export interface RegionTask { label: string; measure: (s: GameState) => [number, number] }
/** A special mission that only exists at one destination. Real work, done once. */
export interface Signal { title: string; cat: CategoryKey; minutes: number; difficulty: Difficulty }
export interface Region {
  key: string
  name: string
  kind: PlaceKind
  stage: string // the stage of personal development it stands for
  line: string
  level: number // player level it needs
  range: number // engine mark it needs
  charts?: number // charted destinations it needs (the mysterious ones)
  x: number // position in the galaxy, 0..760 by 0..1360
  y: number
  size: number
  hue: string
  cats: CategoryKey[]
  boss?: string // boss template that lives here
  campaign?: string
  tasks: RegionTask[]
  signals: Signal[]
}

/** Which library category a past completion belongs to. */
export function completionCategory(c: Completion, s: Pick<GameState, 'skills'>): CategoryKey | undefined {
  if (c.questId.startsWith('tpl:')) return templateById.get(c.questId.slice(4))?.cat
  if (c.questId.startsWith('sig:')) return signalOf(c.questId)?.signal.cat
  for (const id of c.skillIds) { const cat = s.skills[id] && categoryFor(s.skills[id].name); if (cat) return cat }
  return categoryFor(c.questTitle)
}

const done = (n: number): RegionTask => ({ label: `Complete ${n} missions`, measure: (s) => [s.completions.length, n] })
const inCats = (label: string, cats: CategoryKey[], n: number): RegionTask => ({
  label, measure: (s) => [s.completions.filter((c) => { const k = completionCategory(c, s); return !!k && cats.includes(k) }).length, n] })
const streak = (n: number): RegionTask => ({ label: `Reach a ${n}-day streak`, measure: (s) => [longestStreak(s.completions, s.restDays), n] })
const bosses = (n: number): RegionTask => ({ label: n === 1 ? 'Defeat a boss' : `Defeat ${n} bosses`, measure: (s) => [defeatedBossIds(s).length, n] })
const nodes = (n: number): RegionTask => ({ label: n === 1 ? 'Unlock a skill tree node' : `Unlock ${n} skill tree nodes`, measure: (s) => [treeUnlockCount(s.trees), n] })
const camps = (n: number): RegionTask => ({ label: n === 1 ? 'Finish a campaign' : `Finish ${n} campaigns`, measure: (s) => [completedCampaignIds(s).length, n] })
const answered = (n: number): RegionTask => ({ label: `Answer ${n} signals, anywhere`, measure: (s) => [new Set(s.completions.filter((c) => c.questId.startsWith('sig:')).map((c) => c.questId)).size, n] })

const D: Record<string, Difficulty> = { t: 'trivial', e: 'easy', m: 'medium', h: 'hard', x: 'epic' }
/** title | category | minutes | difficulty. The first is always there; better scanners find the rest. */
const signals = (raw: string): Signal[] => raw.trim().split('\n').map((l) => { const [title, cat, min, d] = l.trim().split('|'); return { title, cat: cat as CategoryKey, minutes: +min, difficulty: D[d] } })

/** Keys are saved in players' data, so they never change even when a name does. */
export const REGIONS: Region[] = [
  { key: 'camp', name: 'Lantern Moon', kind: 'moon', stage: 'Beginning', line: 'Every voyage starts with a small light.', level: 1, range: 1, x: 390, y: 1220, size: 118, hue: '#F5B83D', cats: ['organise', 'cooking'], boss: 'procrastinator', campaign: 'home-cook',
    tasks: [{ label: 'Choose 3 skills', measure: (s) => [Object.values(s.skills).filter((k) => !k.archived).length, 3] }, done(3), nodes(1)],
    signals: signals(`Write down why you started, in one sentence|organise|5|t
      Clear one surface you look at every day|organise|10|e
      Cook something for someone else|cooking|40|m
      Plan next week on a single page|organise|20|m`) },
  { key: 'woods', name: 'Whisperwood', kind: 'planet', stage: 'Curiosity', line: 'Quiet trees, loud ideas.', level: 2, range: 2, x: 200, y: 1080, size: 124, hue: '#19D9A2', cats: ['reading', 'creative'], boss: 'scroll-siren', campaign: 'surah',
    tasks: [done(12), streak(3), nodes(4)],
    signals: signals(`Read ten pages outdoors|reading|20|e
      Ask someone what they are reading, and why|reading|10|e
      Draw a leaf as if you had never seen one|creative|15|e
      Spend one evening without a feed|reading|90|h`) },
  { key: 'scholars', name: "Scholar's Reach", kind: 'planet', stage: 'Focus', line: 'The higher the shelf, the better the view.', level: 5, range: 2, x: 560, y: 1010, size: 134, hue: '#6D7CFF', cats: ['study', 'languages'], boss: 'revision-titan', campaign: 'gcse-9',
    tasks: [inCats('Log 10 learning sessions', ['study', 'languages', 'coding', 'quran', 'reading'], 10), bosses(1), nodes(7)],
    signals: signals(`Teach a topic to an empty chair|study|15|m
      Redo the question you got most wrong|study|20|m
      Hold a two-minute conversation in another language|languages|10|h
      Sit a full paper in exam silence|study|90|x`) },
  { key: 'bloom', name: 'Rose Nebula', kind: 'nebula', stage: 'Play', line: 'Nothing here is useful. That is the point.', level: 6, range: 2, x: 366, y: 868, size: 168, hue: '#FF7FA8', cats: ['creative', 'cooking'], boss: 'midnight-moth', campaign: 'home-cook',
    tasks: [inCats('Log 5 creative or cooking sessions', ['creative', 'cooking'], 5), streak(4), answered(3)],
    signals: signals(`Make something badly, on purpose|creative|15|e
      Cook a dish from a country you have never visited|cooking|50|m
      Photograph ten things of one colour|creative|20|e
      Finish a creative project you once dropped|creative|60|h`) },
  { key: 'ridge', name: 'Iron Belt', kind: 'asteroids', stage: 'Strength', line: 'The rocks do not care. Train anyway.', level: 8, range: 3, x: 150, y: 800, size: 150, hue: '#FF8A4C', cats: ['fitness', 'football'], boss: 'comfort-golem', campaign: 'first-5k',
    tasks: [inCats('Log 12 training sessions', ['fitness', 'football'], 12), streak(7), done(40)],
    signals: signals(`Train when you least feel like it|fitness|20|m
      Beat one personal best by the smallest amount|fitness|30|h
      Practise only your weaker foot|football|25|m
      Finish the hardest session you have ever planned|fitness|60|x`) },
  { key: 'relay', name: 'Relay Nine', kind: 'station', stage: 'Initiative', line: 'The crew left. The machines are still waiting for orders.', level: 10, range: 3, x: 600, y: 742, size: 138, hue: '#7DB7FF', cats: ['coding', 'business'], boss: 'procrastinator', campaign: 'small-launch',
    tasks: [inCats('Log 6 coding or business sessions', ['coding', 'business'], 6), nodes(9), answered(5)],
    signals: signals(`Automate one thing you do by hand|coding|45|h
      Fix the oldest small bug in your life|organise|20|e
      Ask one real person what they would pay for|business|15|m
      Publish something with your name on it|coding|60|x`) },
  { key: 'harbour', name: 'Voice Harbour', kind: 'station', stage: 'Courage', line: 'Ships are not built to stay here.', level: 12, range: 3, x: 392, y: 634, size: 146, hue: '#22CDC0', cats: ['confidence', 'business'], boss: 'distraction-hydra', campaign: 'confidence',
    tasks: [inCats('Do 6 brave things', ['confidence', 'business'], 6), camps(1), bosses(2)],
    signals: signals(`Start a conversation with someone new|confidence|5|m
      Ask for the thing you have been avoiding asking for|confidence|10|h
      Speak first in the next group you join|confidence|5|m
      Give a talk to three or more people|confidence|30|x`) },
  { key: 'veil', name: 'The Veil', kind: 'mystery', stage: 'Wonder', line: 'It was not on any chart. Now it is on yours.', level: 7, range: 3, charts: 2, x: 660, y: 500, size: 170, hue: '#B388FF', cats: ['reading', 'quran', 'creative'], boss: 'midnight-moth',
    tasks: [answered(8), streak(10), nodes(12)],
    signals: signals(`Watch the sky for ten minutes, phone away|reading|10|e
      Learn one thing about the universe and tell someone|reading|20|m
      Write a letter to yourself, one year from now|creative|20|m
      Sit in silence until the noise settles|quran|15|m`) },
  { key: 'city', name: 'Clockwork City', kind: 'planet', stage: 'Craft', line: 'Everything here was made by someone who kept going.', level: 16, range: 4, x: 170, y: 520, size: 140, hue: '#E56BFF', cats: ['coding', 'creative'], boss: 'chaos-wyrm', campaign: 'new-language',
    tasks: [done(100), nodes(16), bosses(4)],
    signals: signals(`Build a tool only you need|coding|60|h
      Take something apart to see how it works|coding|30|m
      Repeat one small technique fifty times|creative|40|h
      Ship version two of something you made|coding|90|x`) },
  { key: 'still', name: 'Stillwater', kind: 'planet', stage: 'Balance', line: 'Rest is a skill too.', level: 22, range: 4, x: 440, y: 392, size: 132, hue: '#4CB4FF', cats: ['quran', 'reading', 'organise'], boss: 'midnight-moth', campaign: 'surah',
    tasks: [{ label: 'Take a rest day', measure: (s) => [s.restDays.length, 1] }, streak(21), inCats('Log 20 quiet sessions', ['quran', 'reading', 'organise'], 20)],
    signals: signals(`Sleep before midnight, three nights running|organise|5|m
      Recite slowly, thinking about every word|quran|20|m
      Walk somewhere with no destination|organise|30|e
      Say no to something, kindly|confidence|5|m`) },
  { key: 'cradle', name: "Nova's Cradle", kind: 'mystery', stage: 'Origin', line: 'So this is where the light comes from.', level: 18, range: 4, charts: 5, x: 636, y: 262, size: 190, hue: '#8CF7D6', cats: ['confidence', 'study', 'fitness'], boss: 'consistency-guardian',
    tasks: [camps(2), answered(16), bosses(6)],
    signals: signals(`Thank someone who helped you begin|confidence|10|m
      Help a beginner with something you know well|study|30|m
      Go back to the first thing you found hard|study|30|m
      Set a goal that scares you a little|organise|20|h`) },
  { key: 'summit', name: 'Dawn Star', kind: 'star', stage: 'Mastery', line: 'From here you can see where you started.', level: 30, range: 5, x: 290, y: 170, size: 176, hue: '#F5C451', cats: ['quran', 'study', 'fitness', 'confidence'], boss: 'consistency-guardian', campaign: 'small-launch',
    tasks: [camps(3), bosses(8), done(300)],
    signals: signals(`Teach what took you longest to learn|confidence|45|h
      Write down the ten steps that got you here|creative|30|m
      Do your first mission again, much better|study|45|h
      Choose what you will master next|organise|20|m`) },
]
export const regionByKey = new Map(REGIONS.map((r) => [r.key, r]))
/** Flight routes drawn between destinations. */
export const ROUTES: [string, string][] = [['camp', 'woods'], ['camp', 'scholars'], ['woods', 'bloom'], ['scholars', 'bloom'], ['woods', 'ridge'], ['scholars', 'relay'], ['bloom', 'harbour'], ['ridge', 'harbour'], ['relay', 'harbour'], ['relay', 'veil'], ['harbour', 'city'], ['harbour', 'still'], ['veil', 'cradle'], ['still', 'cradle'], ['city', 'still'], ['still', 'summit'], ['cradle', 'summit']]
/** Before v4 a region opened by level alone. Used once, so nobody loses a place they had already reached. */
export const LEGACY_LEVELS: Record<string, number> = { camp: 1, woods: 3, scholars: 5, ridge: 8, harbour: 12, city: 16, still: 22, summit: 30 }

export const signalKey = (region: string, i: number) => `sig:${region}:${i}`
export function signalOf(questId: string): { region: Region; signal: Signal; index: number } | undefined {
  const [, key, i] = questId.split(':')
  const region = regionByKey.get(key), signal = region?.signals[+i]
  return region && signal ? { region, signal, index: +i } : undefined
}

export interface Requirement { kind: 'level' | 'engine' | 'charts'; label: string; current: number; target: number; done: boolean }
export interface TaskView { label: string; current: number; target: number; done: boolean }
export interface RegionView {
  region: Region
  /** the player has been here */
  open: boolean
  /** every requirement is met but nobody has flown there yet */
  ready: boolean
  /** a mystery the player has not earned the coordinates of yet: name and art stay hidden */
  hidden: boolean
  reqs: Requirement[]
  /** 0..1 towards being able to fly there */
  reach: number
  tasks: TaskView[]
  charted: boolean
  pct: number
  signals: { key: string; signal: Signal; state: 'done' | 'open' | 'faint' }[]
}

export function regionViews(s: GameState): RegionView[] {
  const level = levelFromXp(totalXp(s)).level
  const scan = systemValue(s, 'cockpit')
  const been = new Set(s.discovered)
  const did = new Set(s.completions.filter((c) => c.questId.startsWith('sig:')).map((c) => c.questId))
  const base = REGIONS.map((region) => {
    const open = been.has(region.key)
    const tasks = region.tasks.map((t) => { const [c, target] = t.measure(s); return { label: t.label, current: Math.min(c, target), target, done: c >= target } })
    return { region, open, tasks, charted: open && tasks.every((t) => t.done), pct: tasks.reduce((n, t) => n + t.current / t.target, 0) / tasks.length }
  })
  const charts = base.filter((b) => b.charted).length
  return base.map((b) => {
    const r = b.region
    const req = (kind: Requirement['kind'], label: string, current: number, target: number): Requirement => ({ kind, label, current: Math.min(current, target), target, done: current >= target })
    const reqs = [req('level', `Reach level ${r.level}`, level, r.level), req('engine', `Fit engine Mark ${MARK[r.range]}`, s.ship.engine, r.range)]
    if (r.charts) reqs.push(req('charts', `Chart ${r.charts} destinations`, charts, r.charts))
    const met = reqs.every((q) => q.done)
    return {
      ...b, reqs, ready: !b.open && met, hidden: r.kind === 'mystery' && !b.open,
      reach: reqs.reduce((n, q) => n + q.current / q.target, 0) / reqs.length,
      signals: r.signals.map((signal, i) => { const key = signalKey(r.key, i); return { key, signal, state: did.has(key) ? 'done' : b.open && i < scan ? 'open' : 'faint' } as RegionView['signals'][number] }),
    }
  })
}
export const chartedRegions = (s: GameState) => regionViews(s).filter((r) => r.charted).map((r) => r.region.key)
