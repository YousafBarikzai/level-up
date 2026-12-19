import { useMemo } from 'react'
import { useGameStore } from '../store/useGameStore'
import { questStatus, isOverdue, type QuestStatus } from '../domain/quests'
import type { Quest, Skill } from '../domain/types'
import { useToday } from './useToday'

export interface QuestView {
  quest: Quest
  status: QuestStatus
  overdue: boolean
  skills: Skill[]
}

export function useQuestViews(): QuestView[] {
  const quests = useGameStore((s) => s.quests)
  const skills = useGameStore((s) => s.skills)
  const completions = useGameStore((s) => s.completions)
  const ws = useGameStore((s) => s.profile?.settings.weekStartsOn ?? 1)
  const today = useToday()
  return useMemo(() => {
    const rank = (v: QuestView) => (v.status === 'done' ? 2 : 0) + (v.quest.tier === 'main' ? 0 : 1)
    return Object.values(quests)
      .filter((q) => !q.archived)
      .map((quest) => {
        const status = questStatus(quest, completions, today, ws)
        return {
          quest, status, overdue: isOverdue(quest, status, today),
          skills: quest.skillIds.map((id) => skills[id]).filter(Boolean),
        }
      })
      .sort((a, b) => rank(a) - rank(b) || a.quest.createdAt.localeCompare(b.quest.createdAt))
  }, [quests, skills, completions, ws, today])
}
