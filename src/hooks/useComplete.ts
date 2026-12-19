import { useGameStore } from '../store/useGameStore'
import { useUiStore } from '../store/useUiStore'
import { MILESTONES } from '../domain/milestones'
import { haptic } from './useFeedback'

/** Completes (or undoes) a quest and fires all feedback: fx, toast, level-ups, milestones. */
export function useQuestToggle() {
  return (questId: string, done: boolean, origin?: { x: number; y: number }) => {
    const game = useGameStore.getState()
    const ui = useUiStore.getState()
    if (done) {
      // undo the most recent completion of this quest
      const last = [...game.completions].reverse().find((c) => c.questId === questId)
      if (last) {
        game.undoCompletion(last.id)
        ui.pushToast({ kind: 'info', title: 'Completion undone', subtitle: `−${last.xp} XP` }, 2500)
        ui.say('Completion undone')
      }
      return
    }
    const res = game.completeQuest(questId)
    if (!res) return
    const names = res.completion.skillIds.map((id) => useGameStore.getState().skills[id]?.name).filter(Boolean)
    const bonus = res.completion.xp > res.completion.baseXp
    ui.pushToast({
      kind: 'xp', title: String(res.completion.xp),
      subtitle: `${names.join(', ') || res.completion.questTitle}${bonus ? ' · streak bonus' : ''}`,
      undoCompletionId: res.completion.id,
    })
    ui.say(`Quest complete. Plus ${res.completion.xp} XP`)
    if (origin) ui.burst({ x: origin.x, y: origin.y, text: `+${res.completion.xp} XP`, color: '#19D9A2' })
    haptic(12)
    if (res.levelUps.length) setTimeout(() => ui.queueLevelUps(res.levelUps), 700)
    for (const id of res.newMilestones) {
      const m = MILESTONES.find((x) => x.id === id)
      if (m) setTimeout(() => ui.pushToast({ kind: 'milestone', title: m.title, subtitle: `Milestone: ${m.description}` }, 4500), 900)
    }
  }
}
