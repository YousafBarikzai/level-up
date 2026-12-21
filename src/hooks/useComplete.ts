import { useGameStore } from '../store/useGameStore'
import { useUiStore, type Celebration } from '../store/useUiStore'
import { MILESTONES } from '../domain/milestones'
import { SKILL_MILESTONES, journeyName } from '../domain/skillpath'
import { NOVA_LINES } from '../domain/cosmetics'
import { haptic } from './useFeedback'

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]

/** Completes (or undoes) a quest and fires all feedback: fx, XP flight, toast, Nova, celebrations. */
export function useQuestToggle() {
  return (questId: string, done: boolean, origin?: { x: number; y: number }) => {
    const game = useGameStore.getState()
    const ui = useUiStore.getState()
    if (done) {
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
    const st = useGameStore.getState()
    const names = res.completion.skillIds.map((id) => st.skills[id]?.name).filter(Boolean)
    const bonus = res.completion.xp > res.completion.baseXp
    ui.pushToast({
      kind: 'xp', title: String(res.completion.xp),
      subtitle: `${names.join(', ') || res.completion.questTitle}${bonus ? ' · streak bonus' : ''}`,
      undoCompletionId: res.completion.id,
    })
    ui.say(`Quest complete. Plus ${res.completion.xp} XP`)
    if (origin) {
      ui.burst({ x: origin.x, y: origin.y, text: `+${res.completion.xp} XP`, color: '#19D9A2' })
      ui.flyXp({ x: origin.x, y: origin.y, orbs: Math.min(9, 4 + Math.round(res.completion.xp / 40)) })
    }
    haptic(12)

    // Nova reacts
    const big = res.levelUps.some((l) => l.kind === 'player') || res.bossesDefeated.length > 0
    ui.novaReact(big ? 'celebrate' : 'happy', big ? pick(res.bossesDefeated.length ? NOVA_LINES.boss : NOVA_LINES.level) : pick(NOVA_LINES.done), 4500)

    // cinematic queue
    const list: Celebration[] = []
    for (const l of res.levelUps) {
      if (l.kind === 'player') list.push({ type: 'level', from: l.from, to: l.to })
      else list.push({ type: 'skill', skillId: l.skillId!, from: l.from, to: l.to })
    }
    for (const b of res.bossesDefeated) list.push({ type: 'boss', boss: b })
    for (const id of res.newMilestones) {
      const m = MILESTONES.find((x) => x.id === id)
      if (m) list.push({ type: 'unlock', title: m.title, subtitle: `Achievement · ${m.description}`, icon: m.icon })
    }
    for (const b of res.badges) {
      const sk = st.skills[b.skillId]
      const ms = SKILL_MILESTONES.find((x) => x.level === b.level)
      if (sk && ms) list.push({ type: 'unlock', title: `${sk.name}: ${ms.title}`, subtitle: `Skill badge · ${journeyName(sk)}`, icon: sk.icon, color: sk.color })
    }
    if (list.length) setTimeout(() => useUiStore.getState().queueCelebrations(list), 1100)
  }
}
