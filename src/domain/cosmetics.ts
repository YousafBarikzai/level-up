export interface NovaPalette { accent: string; accent2: string; body1: string; body2: string }
export const NOVA_PALETTES: Record<string, NovaPalette> = {
  aurora: { accent: '#7C5CFF', accent2: '#19D9A2', body1: '#F4F5FF', body2: '#B8BDE6' },
  ember: { accent: '#FF8A4C', accent2: '#F5C451', body1: '#FFF6EE', body2: '#E8BFA3' },
  tide: { accent: '#3FA9FF', accent2: '#2DE0C2', body1: '#F0FAFF', body2: '#A9CFE6' },
  void: { accent: '#E56BFF', accent2: '#8A5CFF', body1: '#F6EEFF', body2: '#BCA3E0' },
  moss: { accent: '#6FBF4A', accent2: '#D8F28A', body1: '#F6FBEF', body2: '#B9CFA6' },
  rose: { accent: '#FF7FA8', accent2: '#FFD0DE', body1: '#FFF5F8', body2: '#E6B6C6' },
  slate: { accent: '#8FA3C8', accent2: '#E4EDFF', body1: '#5B6785', body2: '#38425E' },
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
  first: ['Hi! I’m Nova. Shall we begin?'],
  welcome: ['Welcome back, hero.', 'There you are! I kept your spot warm.', 'New day, new quest?'],
  rest: ['Resting is part of the quest.', 'Recharge. The mountain will wait.', 'Good call. I will nap too.'],
  back: ['You rested, so I kept your streak safe.'],
  poke: ['Hey, that tickles!', 'Boop received.', 'Again! Again!', 'I am a very serious companion.', 'Careful, I am mostly starlight.'],
  dizzy: ['Whoa... the stars are spinning.'],
  equip: ['Ooh, this suits me!', 'How do I look?', 'I feel taller.', 'Is this what cool feels like?'],
  campaign: ['A whole chapter, finished!'],
  coins: ['Shiny! Well earned.'],
}
