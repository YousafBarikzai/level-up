export interface CosmeticSet {
  key: string
  name: string
  blurb: string
  unlock: { kind: 'free' } | { kind: 'level'; level: number } | { kind: 'streak'; days: number } | { kind: 'plus' }
}

/** Each set is both a UI theme and a Nova appearance. Players pick them independently. */
export const COSMETIC_SETS: CosmeticSet[] = [
  { key: 'aurora', name: 'Aurora', blurb: 'The original Midnight Ascent.', unlock: { kind: 'free' } },
  { key: 'ember', name: 'Ember', blurb: 'Forged in streak fire.', unlock: { kind: 'level', level: 8 } },
  { key: 'tide', name: 'Tide', blurb: 'Calm focus under pressure.', unlock: { kind: 'streak', days: 7 } },
  { key: 'void', name: 'Void', blurb: 'Plus preview: deep-space magenta.', unlock: { kind: 'plus' } },
  { key: 'solar', name: 'Solar', blurb: 'Plus preview: molten gold.', unlock: { kind: 'plus' } },
]

export function unlockText(s: CosmeticSet): string {
  const u = s.unlock
  return u.kind === 'free' ? 'Unlocked' : u.kind === 'level' ? `Reach level ${u.level}` : u.kind === 'streak' ? `Reach a ${u.days}-day streak` : 'Level Up Plus (preview)'
}

export function isUnlocked(s: CosmeticSet, ctx: { level: number; bestStreak: number; plusDemo: boolean }): boolean {
  const u = s.unlock
  if (u.kind === 'free') return true
  if (u.kind === 'level') return ctx.level >= u.level
  if (u.kind === 'streak') return ctx.bestStreak >= u.days
  return ctx.plusDemo
}

export interface NovaPalette { accent: string; accent2: string; body1: string; body2: string }
export const NOVA_PALETTES: Record<string, NovaPalette> = {
  aurora: { accent: '#7C5CFF', accent2: '#19D9A2', body1: '#F4F5FF', body2: '#B8BDE6' },
  ember: { accent: '#FF8A4C', accent2: '#F5C451', body1: '#FFF6EE', body2: '#E8BFA3' },
  tide: { accent: '#3FA9FF', accent2: '#2DE0C2', body1: '#F0FAFF', body2: '#A9CFE6' },
  void: { accent: '#E56BFF', accent2: '#8A5CFF', body1: '#F6EEFF', body2: '#BCA3E0' },
  solar: { accent: '#F5C451', accent2: '#FFE9A8', body1: '#FFFBEA', body2: '#E6D08A' },
}

export const NOVA_STAGES = [
  { stage: 1, from: 1, name: 'Spark' },
  { stage: 2, from: 5, name: 'Glow' },
  { stage: 3, from: 10, name: 'Flare' },
  { stage: 4, from: 20, name: 'Prime' },
  { stage: 5, from: 35, name: 'Supernova' },
]
export function novaStage(level: number) {
  let cur = NOVA_STAGES[0]
  for (const s of NOVA_STAGES) if (level >= s.from) cur = s
  return cur
}

export const NOVA_LINES = {
  idle: [
    'Small steps still count.', 'Ready when you are.', 'One quest. Then the next.', 'Your future self says thanks.',
    'Consistency beats intensity.', 'Let’s make today count.', 'Progress is quiet. Keep going.', 'Hydrate. Then conquer.',
  ],
  done: ['Nice one!', 'XP secured.', 'That’s how it’s done.', 'Another step up!', 'Boom. Progress.', 'Look at you go!'],
  level: ['LEVEL UP! I felt that!', 'We’re evolving!', 'Higher ground. Let’s go!'],
  boss: ['The boss is down!', 'Legendary work!'],
  streak: ['Streak alive. Keep it burning.'],
  none: ['Add a quest and I’ll cheer you on.'],
  welcome: ['Welcome back, hero.'],
}
