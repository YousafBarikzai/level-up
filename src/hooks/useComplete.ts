import { useGameStore, type CompleteResult } from '../store/useGameStore'
import { useUiStore, type Celebration } from '../store/useUiStore'
import { MILESTONES } from '../domain/milestones'
import { SKILL_MILESTONES, journeyName } from '../domain/skillpath'
import { NOVA_LINES, novaStage } from '../domain/cosmetics'
import { shipClass } from '../domain/ship'
import { itemById } from '../domain/items'
import { haptic } from './useFeedback'

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]
export interface Point { x: number; y: number }
export const pointOf = (el: Element): Point => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }

/** Items worth a reveal: free things and things bought in the shop are announced elsewhere. */
export const revealItems = (ids: string[]) => ids.filter((id) => { const k = itemById.get(id)?.unlock.kind; return k && k !== 'free' && k !== 'shop' && k !== 'plus' })

/** One place that turns the result of real effort into feedback: fx, XP flight, toast, Nova, cinematics. */
export function playOut(res: CompleteResult, origin?: Point) {
  const ui = useUiStore.getState()
  const st = useGameStore.getState()
  const names = res.completion.skillIds.map((id) => st.skills[id]?.name).filter(Boolean)
  const bonus = res.completion.xp > res.completion.baseXp
  ui.pushToast({
    kind: 'xp', title: String(res.completion.xp), coins: res.coins,
    subtitle: `${names.join(', ') || res.completion.questTitle}${bonus ? ' · streak bonus' : ''}`,
    undoCompletionId: res.completion.id,
  })
  ui.say(`Mission complete. Plus ${res.completion.xp} XP and ${res.coins} coins`)
  if (origin) {
    ui.burst({ x: origin.x, y: origin.y, text: `+${res.completion.xp} XP`, color: '#19D9A2' })
    ui.flyXp({ x: origin.x, y: origin.y, orbs: Math.min(9, 4 + Math.round(res.completion.xp / 40)) })
  }
  haptic(12)

  const levelled = res.levelUps.find((l) => l.kind === 'player')
  const big = !!levelled || res.bossesDefeated.length > 0 || !!res.campaignDone
  ui.novaReact(big ? 'celebrate' : pick(['happy', 'proud', 'love', 'wink']) as 'happy',
    big ? pick(res.bossesDefeated.length ? NOVA_LINES.boss : res.campaignDone ? NOVA_LINES.campaign : NOVA_LINES.level) : pick(NOVA_LINES.done), 4500)

  const list: Celebration[] = []
  for (const l of res.levelUps) {
    if (l.kind === 'player') {
      list.push({ type: 'level', from: l.from, to: l.to })
      const x = shipClass(l.from).cls, y = shipClass(l.to).cls
      if (y > x) list.push({ type: 'ship', from: x, to: y })
      const a = novaStage(l.from).stage, b = novaStage(l.to).stage
      if (b > a) list.push({ type: 'evolve', from: a, to: b })
    } else list.push({ type: 'skill', skillId: l.skillId!, from: l.from, to: l.to })
  }
  for (const boss of res.bossesDefeated) list.push({ type: 'boss', boss })
  if (res.campaignDone) list.push({ type: 'campaign', campaign: res.campaignDone })
  for (const region of res.regionsCharted) list.push({ type: 'region', region })
  const items = revealItems(res.newItems)
  if (items.length) list.push({ type: 'item', ids: items })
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

/** Completes (or undoes) a quest from the player's own list. */
export function useQuestToggle() {
  return (questId: string, done: boolean, origin?: Point) => {
    const game = useGameStore.getState()
    if (done) {
      const last = [...game.completions].reverse().find((c) => c.questId === questId)
      if (last) undoWithNote(last.id, last.xp)
      return
    }
    const res = game.completeQuest(questId)
    if (res) playOut(res, origin)
  }
}
export function undoWithNote(completionId: string, xp: number) {
  const ui = useUiStore.getState()
  useGameStore.getState().undoCompletion(completionId)
  ui.pushToast({ kind: 'info', title: 'Completion undone', subtitle: `−${xp} XP` }, 2500)
  ui.say('Completion undone')
}
export function completeTemplate(id: string, origin?: Point) {
  const res = useGameStore.getState().completeTemplate(id)
  if (res) playOut(res, origin)
  return res
}
export function completeStep(campaignId: string, origin?: Point) {
  const res = useGameStore.getState().completeStep(campaignId)
  if (res) playOut(res, origin)
  return res
}
export function completeSignal(key: string, origin?: Point) {
  const res = useGameStore.getState().completeSignal(key)
  if (res) playOut(res, origin)
  return res
}
