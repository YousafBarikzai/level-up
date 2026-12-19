import type { Completion, Quest } from './types'
import { addDays, weekStart } from './dates'

export type QuestStatus = 'available' | 'done'

/** Is a quest completable right now (as of local date `today`)? */
export function questStatus(
  quest: Quest,
  completions: Completion[],
  today: string,
  weekStartsOn: 0 | 1,
): QuestStatus {
  const mine = completions.filter((c) => c.questId === quest.id)
  if (quest.recurrence === 'once') return mine.length > 0 ? 'done' : 'available'
  if (quest.recurrence === 'daily') return mine.some((c) => c.date === today) ? 'done' : 'available'
  const ws = weekStart(today, weekStartsOn)
  const we = addDays(ws, 6)
  return mine.some((c) => c.date >= ws && c.date <= we) ? 'done' : 'available'
}

export function isOverdue(quest: Quest, status: QuestStatus, today: string): boolean {
  return quest.recurrence === 'once' && status === 'available' && !!quest.dueDate && quest.dueDate < today
}

/** Next reset label for a done recurring quest. */
export function resetLabel(quest: Quest, weekStartsOn: 0 | 1): string {
  if (quest.recurrence === 'daily') return 'resets tomorrow'
  if (quest.recurrence === 'weekly') return weekStartsOn === 1 ? 'resets Mon' : 'resets Sun'
  return ''
}
