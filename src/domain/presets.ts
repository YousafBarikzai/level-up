import type { Difficulty, Recurrence } from './types'

export interface SkillPreset {
  key: string
  name: string
  icon: string
  color: string
  category: string
  starterQuest: { title: string; difficulty: Difficulty; recurrence: Recurrence }
}

export const SKILL_COLORS = [
  '#7C5CFF', '#6D7CFF', '#4CB4FF', '#22CDC0', '#19D9A2',
  '#9BD94A', '#F5B83D', '#FF8A4C', '#FF6B8A', '#E56BFF',
]

export const SKILL_ICONS = [
  'BookOpen', 'BookMarked', 'Languages', 'Goal', 'Dumbbell', 'ChefHat', 'Mic', 'ListChecks',
  'GraduationCap', 'Brain', 'Pen', 'Music', 'Palette', 'Code', 'Heart', 'Moon',
  'Sun', 'Droplets', 'Bike', 'Footprints', 'Camera', 'Gamepad2', 'Briefcase', 'Wallet',
  'Leaf', 'Coffee', 'Sparkles', 'Shield', 'Rocket', 'Flame', 'Star', 'Target',
]

export const SKILL_PRESETS: SkillPreset[] = [
  { key: 'revision', name: 'Academic Revision', icon: 'GraduationCap', color: '#6D7CFF', category: 'Learning',
    starterQuest: { title: 'Revise for 30 minutes', difficulty: 'easy', recurrence: 'daily' } },
  { key: 'quran', name: 'Quran Memorisation', icon: 'BookMarked', color: '#19D9A2', category: 'Faith',
    starterQuest: { title: 'Memorise or revise a few ayat', difficulty: 'medium', recurrence: 'daily' } },
  { key: 'arabic', name: 'Arabic', icon: 'Languages', color: '#F5B83D', category: 'Learning',
    starterQuest: { title: 'Learn 5 new Arabic words', difficulty: 'easy', recurrence: 'daily' } },
  { key: 'football', name: 'Football', icon: 'Goal', color: '#9BD94A', category: 'Sport',
    starterQuest: { title: 'Ball-control drills', difficulty: 'medium', recurrence: 'weekly' } },
  { key: 'calisthenics', name: 'Calisthenics', icon: 'Dumbbell', color: '#FF8A4C', category: 'Fitness',
    starterQuest: { title: 'Push-up and pull-up session', difficulty: 'medium', recurrence: 'daily' } },
  { key: 'cooking', name: 'Cooking', icon: 'ChefHat', color: '#FF6B8A', category: 'Life skills',
    starterQuest: { title: 'Cook a meal from scratch', difficulty: 'medium', recurrence: 'weekly' } },
  { key: 'confidence', name: 'Confidence & Speaking', icon: 'Mic', color: '#E56BFF', category: 'Personal',
    starterQuest: { title: 'Speak up once in a group', difficulty: 'hard', recurrence: 'weekly' } },
  { key: 'habits', name: 'Personal Habits', icon: 'ListChecks', color: '#22CDC0', category: 'Personal',
    starterQuest: { title: 'Make bed and plan the day', difficulty: 'trivial', recurrence: 'daily' } },
]

export const AVATAR_ICONS = ['Sword', 'Shield', 'Rocket', 'Flame', 'Crown', 'Zap', 'Ghost', 'Star']
