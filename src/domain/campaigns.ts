import type { Campaign, CampaignStep, Completion, Difficulty } from './types'
import type { CategoryKey } from './library'

export interface CampaignTemplate {
  key: string
  title: string
  description: string
  icon: string
  color: string
  cat: CategoryKey
  steps: Omit<CampaignStep, 'id'>[]
}

const D: Record<string, Difficulty> = { t: 'trivial', e: 'easy', m: 'medium', h: 'hard', x: 'epic' }
/** title | times | difficulty | detail */
const steps = (s: string): CampaignTemplate['steps'] =>
  s.trim().split('\n').map((l) => { const [title, n, d, detail] = l.split('|'); return { title: title.trim(), target: Number(n), difficulty: D[d], detail } })

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  { key: 'gcse-9', title: 'GCSE Grade 9 Journey', cat: 'study', icon: 'GraduationCap', color: '#6D7CFF',
    description: 'From an honest baseline to exam-day calm, one subject at a time.',
    steps: steps(`
Sit a baseline past paper|1|h|No revision first. You are measuring, not performing.
List your five weakest topics|1|e|Use the marks you dropped, not a feeling.
Revise each weak topic|5|m|One topic per session, ending with recall from memory.
Make flashcards that stick|3|m|One idea per card.
Practise questions by topic|6|h|Mix easy and brutal.
Sit a second timed paper|1|x|Same conditions as the first.
Close the last gaps|3|h|Only the marks you still dropped.
Full mock, exam conditions|2|x|Then rest. You have done the work.`) },
  { key: 'new-language', title: 'Learn a Programming Language', cat: 'coding', icon: 'Code', color: '#22CDC0',
    description: 'Skip tutorial limbo. Build your way to fluency.',
    steps: steps(`
Set up and print something silly|1|e|Editor, compiler, first line of output.
Learn the core syntax|4|m|Variables, loops, functions, collections.
Solve small problems|8|m|Ten lines each is plenty.
Read real code|2|m|Find one idiom you did not know.
Build a tiny tool|1|h|Something you would really use once.
Write tests and fix what breaks|2|h|The bugs you find are the lesson.
Ship a project and share it|1|x|Unfinished and public beats perfect and hidden.`) },
  { key: 'surah', title: 'Memorise a Chosen Surah', cat: 'quran', icon: 'BookMarked', color: '#19D9A2',
    description: 'Choose a surah and carry it with you, ayah by ayah.',
    steps: steps(`
Choose your surah and listen to it|2|e|Follow the text with your finger while you listen.
Read it with a translation|1|m|Note the line that stays with you.
Memorise the first third|4|h|Link every new ayah to the one before it.
Memorise the middle third|4|h|Start each session by revising the first part.
Memorise the final third|4|h|Same rhythm, no rushing.
Recite it all from memory|3|h|Check against the mushaf each time.
Recite it to a teacher or family member|1|x|Ask them to stop you at every slip.
Revise it once a week|4|e|This is how it stays.`) },
  { key: 'five-tricks', title: 'Master Five Football Tricks', cat: 'football', icon: 'Goal', color: '#9BD94A',
    description: 'From the garden to a real match.',
    steps: steps(`
The step-over|3|m|Slow feet first, then sell it with your shoulders.
The drag-back turn|3|m|Protect the ball with your body.
The Cruyff turn|3|m|Fake the pass. Mean it.
The elastico|4|h|Outside, then inside, in one touch.
The roulette|4|h|Keep the ball under your sole.
Chain two together at speed|3|h|Cones, then a friend.
Use one in a match|1|x|Win or lose the ball, you did it.`) },
  { key: 'confidence', title: 'The Confidence Challenge', cat: 'confidence', icon: 'Mic', color: '#E56BFF',
    description: 'Each step is a little braver than the last.',
    steps: steps(`
Hold eye contact and say hello|3|e|Three people. That is all.
Give a sincere compliment|3|e|Be specific.
Ask a question in a group|2|m|Prepare the first six words.
Speak for one minute on camera|2|m|Watch it once. Keep one thing, change one thing.
Start a conversation with someone new|2|h|Ask, then listen.
Disagree politely|1|h|Try: I see it a little differently.
Present to a real audience|1|x|Know your first and last line by heart.`) },
  { key: 'first-5k', title: 'Run Your First 5K', cat: 'fitness', icon: 'Footprints', color: '#FF8A4C',
    description: 'Walk, jog, run. Every pace counts.',
    steps: steps(`
Walk for 30 minutes|3|e|Comfortable shoes, no watch.
Alternate jogging and walking|4|m|One minute of each.
Jog for ten minutes without stopping|3|m|Slow enough to talk.
Run two kilometres|3|h|Finish feeling you could go on.
Run three and a half kilometres|2|h|Rest the day before.
Run five kilometres|1|x|Then tell someone.`) },
  { key: 'home-cook', title: 'Cook for the Table', cat: 'cooking', icon: 'ChefHat', color: '#FF6B8A',
    description: 'Build a small, reliable repertoire and feed people you love.',
    steps: steps(`
Master eggs|2|e|Scrambled and omelette.
One great pasta or rice dish|2|m|Make the sauce yourself.
Bake something simple|1|m|Weigh everything.
Cook a dish from your family|1|h|Ask for the story as well as the recipe.
Cook dinner for everyone|1|x|Dessert is optional. Washing up is not.`) },
  { key: 'small-launch', title: 'Launch Something Small', cat: 'business', icon: 'Rocket', color: '#F5B83D',
    description: 'Idea to first customer without waiting to feel ready.',
    steps: steps(`
Write twenty ideas|1|e|Do not judge until you reach twenty.
Talk to three people with the problem|3|h|Ask about their week, not your idea.
Write a one-page plan|1|m|Who, what, how much.
Make the simplest version|3|h|Embarrassing is fine.
Offer it to five people|5|h|A message counts.
Deliver it and ask what to fix|1|x|This is the whole game.`) },
]

export interface StepView extends CampaignStep { count: number; state: 'done' | 'current' | 'locked' }
export interface CampaignProgress { steps: StepView[]; done: boolean; doneCount: number; current?: StepView; pct: number }

export const stepKey = (campaignId: string, stepId: string) => `camp:${campaignId}:${stepId}`

/** Pure: derived from the log, so undo steps a campaign back and nothing can drift. */
export function campaignProgress(c: Campaign, completions: Completion[]): CampaignProgress {
  const prefix = `camp:${c.id}:`
  const counts: Record<string, number> = {}
  for (const x of completions) if (x.questId.startsWith(prefix)) { const k = x.questId.slice(prefix.length); counts[k] = (counts[k] ?? 0) + 1 }
  let open = true
  const views = c.steps.map((s): StepView => {
    const count = Math.min(s.target, counts[s.id] ?? 0)
    const finished = open && count >= s.target
    const state = finished ? 'done' : open ? 'current' : 'locked'
    if (!finished) open = false
    return { ...s, count, state }
  })
  const total = c.steps.reduce((n, s) => n + s.target, 0) || 1
  const got = views.reduce((n, s) => n + (s.state === 'locked' ? 0 : s.count), 0)
  return {
    steps: views, done: views.length > 0 && views.every((v) => v.state === 'done'), doneCount: views.filter((v) => v.state === 'done').length,
    current: views.find((v) => v.state === 'current'), pct: got / total,
  }
}

export function completedCampaignIds(s: { campaigns: Record<string, Campaign>; completions: Completion[] }): string[] {
  return Object.values(s.campaigns).filter((c) => campaignProgress(c, s.completions).done).map((c) => c.id)
}
