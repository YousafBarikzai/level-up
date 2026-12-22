import type { Completion, NodeGoal, Skill, SkillTree, TreeNode } from './types'
import { categoryFor, type CategoryKey } from './library'
import { levelFromXp } from './levels'
import { skillXpMap } from './progress'

/** Layouts: [column, row, parent indexes]. Three silhouettes so skills do not all look alike. */
type Shape = [number, number, number[]][]
const DIAMOND: Shape = [[2, 0, []], [1, 1, [0]], [3, 1, [0]], [0, 2, [1]], [2, 2, [1, 2]], [4, 2, [2]], [1, 3, [3, 4]], [3, 3, [4, 5]], [2, 4, [6, 7]]]
const FORK: Shape = [[2, 0, []], [2, 1, [0]], [0, 2, [1]], [2, 2, [1]], [4, 2, [1]], [0, 3, [2]], [2, 3, [3]], [4, 3, [4]], [2, 4, [5, 6, 7]]]
const TWIN: Shape = [[1, 0, []], [3, 0, []], [1, 1, [0]], [3, 1, [1]], [2, 2, [2, 3]], [0, 3, [2]], [2, 3, [4]], [4, 3, [3]], [2, 4, [5, 6, 7]]]

export interface TreeTemplate { key: string; name: string; cats: CategoryKey[]; shape: Shape; nodes: string }

/** title | icon | goal (sN sessions, lN skill level, c = self-check) | detail */
export const TREE_TEMPLATES: TreeTemplate[] = [
  { key: 'revision', name: 'The Exam Tree', cats: ['study'], shape: DIAMOND, nodes: `
Open the books|BookOpen|s1|Your first study session.
Active recall|Brain|s4|Test yourself before you re-read.
Focus blocks|Target|s4|Twenty-five minutes, phone away.
Flashcard deck|ListChecks|c|You have a deck you really use.
Weak-topic hunter|Shield|s12|You go looking for what you do not know.
Timed practice|Zap|c|You can finish a paper in time.
Teach it|Mic|c|You can explain a topic with no notes.
Exam technique|Star|l5|You know what the examiner wants.
Exam ready|Crown|l8|Calm, prepared, done.` },
  { key: 'quran', name: 'The Garden of Hifz', cats: ['quran'], shape: FORK, nodes: `
Begin with intention|Moon|s1|The first session is the hardest.
Daily recitation|BookOpen|s5|A little, every day.
Tajweed basics|Mic|c|You can name and apply three rules.
First surah by heart|BookMarked|c|Recited without looking.
Listen and follow|Heart|s10|You recognise the melody of your page.
Beautiful recitation|Star|c|A teacher has checked your recitation.
Half a juz|Shield|l5|Memorised and revised.
Understand the words|Languages|c|You can explain a page in your own words.
Carry a full juz|Crown|l8|Held, revised and recited.` },
  { key: 'arabic', name: 'The Script and the Voice', cats: ['languages'], shape: TWIN, nodes: `
Learn the letters|Pen|s1|Shape and sound.
Say hello|Mic|s1|Greetings and introductions.
Read slowly|BookOpen|s5|Whole words without stopping.
First 100 words|ListChecks|c|You can use them, not just know them.
Build sentences|Brain|s12|Your own, about your own life.
Write a paragraph|Pen|c|No translator.
Everyday grammar|Star|l5|Past, present, questions.
Five-minute chat|Heart|c|With a real person.
Hold a conversation|Crown|l8|Fluent enough to enjoy it.` },
  { key: 'football', name: 'The Pitch', cats: ['football'], shape: FORK, nodes: `
First session|Footprints|s1|Boots on.
Ball mastery|Goal|s4|The ball sticks to your feet.
Dribbling|Zap|s8|Past a cone, then past a person.
Passing range|Target|s8|Short, long, either side.
Finishing|Flame|s8|Corners before power.
Signature move|Star|c|You used it in a match.
Both feet|Shield|l4|No weak side.
Free kicks|Rocket|c|Over the wall, on target.
Match winner|Crown|l8|You changed a game.` },
  { key: 'coding', name: 'The Compiler', cats: ['coding'], shape: TWIN, nodes: `
Hello, world|Code|s1|It runs.
Think in steps|Brain|s1|Problem first, code second.
Core syntax|ListChecks|s5|Loops, functions, data.
Debugging|Shield|s5|You read the error message first.
Solve problems|Target|s12|Twenty small wins.
Interfaces|Palette|c|Something a person can use.
Tests|CheckCheck|c|You trust your changes.
Data|BookMarked|c|You store and query it.
Ship a real app|Rocket|l8|Someone else used it.` },
  { key: 'fitness', name: 'The Iron Path', cats: ['fitness'], shape: DIAMOND, nodes: `
Show up|Footprints|s1|Shoes on. That counts.
Push|Dumbbell|s4|Push-ups with good form.
Pull|Shield|s4|Rows, then pull-ups.
Core of stone|Target|c|A two-minute plank.
Conditioning|Flame|s12|Your breathing recovers faster.
Mobility|Leaf|c|Deep squat, heels down.
Strength base|Zap|l5|Ten strict pull-ups or your equivalent.
Skill work|Star|c|A handstand, muscle-up or personal goal.
Athlete|Crown|l8|You look forward to training.` },
  { key: 'cooking', name: 'The Kitchen', cats: ['cooking'], shape: DIAMOND, nodes: `
First dish|ChefHat|s1|Edible counts.
Knife skills|Sword|s3|Even slices, safe fingers.
Heat control|Flame|s3|You know when to turn it down.
Eggs, three ways|Sun|c|All of them good.
Sauces|Droplets|s8|From scratch.
Baking|Coffee|c|It rose.
Season by taste|Star|c|No recipe needed.
Five-dish repertoire|ListChecks|l5|You could cook all week.
Host a dinner|Crown|l8|They asked for seconds.` },
  { key: 'voice', name: 'The Open Voice', cats: ['confidence'], shape: DIAMOND, nodes: `
First words|Mic|s1|You spoke up.
Body language|Shield|s3|Tall, open, still.
Clear voice|Music|s3|Slower than feels natural.
Small talk|Coffee|c|Three questions ready.
Speak in a group|Star|s8|Your hand goes up.
Handle nerves|Heart|c|You have a routine that works.
Tell a story|BookOpen|c|Beginning, turn, end.
Present|Target|l5|Real audience, real topic.
Own the room|Crown|l8|You enjoyed it.` },
  { key: 'journey', name: 'The Long Road', cats: ['reading', 'business', 'organise', 'creative'], shape: DIAMOND, nodes: `
First step|Footprints|s1|You began.
Find a rhythm|Sun|s4|A time and a place for it.
Learn the basics|BookOpen|s4|Enough to be dangerous.
Get feedback|Heart|c|You asked someone who knows.
Regular practice|Flame|s12|It is part of the week now.
Make something|Pen|c|Finished, not perfect.
Go deeper|Brain|l4|You found the hard part and stayed.
Share it|Star|c|Somebody else saw it.
Mastery|Crown|l8|People ask you for advice.` },
]

const goalOf = (s: string): NodeGoal => (s === 'c' ? { type: 'check' } : { type: s[0] === 'l' ? 'level' : 'sessions', n: Number(s.slice(1)) })

export function buildTree(templateKey: string): SkillTree {
  const t = TREE_TEMPLATES.find((x) => x.key === templateKey) ?? TREE_TEMPLATES[TREE_TEMPLATES.length - 1]
  const nodes = t.nodes.trim().split('\n').map((line, i): TreeNode => {
    const [title, icon, goal, detail] = line.split('|')
    const [x, y, parents] = t.shape[i]
    return { id: `n${i}`, title, icon, detail, x, y, parents: parents.map((p) => `n${p}`), goal: goalOf(goal) }
  })
  return { name: t.name, template: t.key, nodes, unlocked: {} }
}

export function treeTemplateFor(skillName: string): string {
  const cat = categoryFor(skillName)
  return TREE_TEMPLATES.find((t) => cat && t.cats.includes(cat))?.key ?? 'journey'
}
export const defaultTree = (skill: Pick<Skill, 'name'>) => buildTree(treeTemplateFor(skill.name))
export const emptyTree = (name: string): SkillTree => ({
  name, nodes: [{ id: 'n0', title: 'First step', icon: 'Footprints', x: 2, y: 0, parents: [], goal: { type: 'sessions', n: 1 } }], unlocked: {},
})

export interface NodeView extends TreeNode { state: 'unlocked' | 'ready' | 'open' | 'locked'; current: number; target: number }

/** unlocked: claimed · ready: goal met, waiting for a tap · open: in progress · locked: parents first */
export function treeViews(tree: SkillTree, skillId: string, completions: Completion[]): NodeView[] {
  const sessions = completions.filter((c) => c.skillIds.includes(skillId)).length
  const level = levelFromXp(skillXpMap(completions)[skillId] ?? 0).level
  return tree.nodes.map((n) => {
    const target = n.goal.type === 'check' ? 1 : n.goal.n
    const current = n.goal.type === 'check' ? (tree.unlocked[n.id] ? 1 : 0) : Math.min(target, n.goal.type === 'level' ? level : sessions)
    const reachable = n.parents.every((p) => tree.unlocked[p] || !tree.nodes.some((x) => x.id === p))
    const state = tree.unlocked[n.id] ? 'unlocked' : !reachable ? 'locked' : n.goal.type === 'check' || current >= target ? 'ready' : 'open'
    return { ...n, state, current, target }
  })
}

export const goalText = (g: NodeGoal): string =>
  g.type === 'check' ? 'Unlock it when you can honestly say yes' : g.type === 'level' ? `Reach skill level ${g.n}` : `${g.n} ${g.n === 1 ? 'session' : 'sessions'} in this skill`

/** First free spot below a parent for a new branch. */
export function placeChild(tree: SkillTree, parent: TreeNode): { x: number; y: number } {
  const taken = new Set(tree.nodes.map((n) => `${n.x},${n.y}`))
  for (let y = parent.y + 1; ; y++) {
    const cols = [parent.x, parent.x - 1, parent.x + 1, parent.x - 2, parent.x + 2, 0, 1, 2, 3, 4].filter((x) => x >= 0 && x <= 4)
    const x = cols.find((c) => !taken.has(`${c},${y}`))
    if (x !== undefined) return { x, y }
  }
}
export const treeUnlockCount = (trees: Record<string, SkillTree>) => Object.values(trees).reduce((n, t) => n + Object.keys(t.unlocked).length, 0)
