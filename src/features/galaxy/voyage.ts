import { useGameStore } from '../../store/useGameStore'
import { useUiStore, type Celebration } from '../../store/useUiStore'
import { NOVA_LINES } from '../../domain/cosmetics'
import { revealItems } from '../../hooks/useComplete'

/** Flies the ship to a destination and plays the journey. Returns false if it cannot get there yet. */
export function voyageTo(key: string): boolean {
  const from = useGameStore.getState().mapAt
  const r = useGameStore.getState().travel(key)
  if (!r) return false
  const list: Celebration[] = [{ type: 'voyage', from, to: key, first: r.first }]
  if (r.charted) list.push({ type: 'region', region: key })
  const items = revealItems(r.newItems)
  if (items.length) list.push({ type: 'item', ids: items })
  const ui = useUiStore.getState()
  ui.queueCelebrations(list)
  ui.novaReact(r.first ? 'surprised' : 'happy', NOVA_LINES.arrive[r.first ? 1 : 0], 9000)
  return true
}
