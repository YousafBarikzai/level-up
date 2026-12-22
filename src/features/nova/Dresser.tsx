import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '../../components/ui/primitives'
import { ItemTile } from './ItemTile'
import { itemsIn, OPTIONAL_SLOTS, owns, RARITY_COLOR, SLOT_LABEL, unlockHint, equipped, type Item } from '../../domain/items'
import { coinBalance } from '../../domain/coins'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { haptic } from '../../hooks/useFeedback'
import type { CosmeticSlot } from '../../domain/types'

/** Buys an item and says so. Returns whether it worked. */
export function purchase(item: Item): boolean {
  const ok = useGameStore.getState().buyItem(item.id)
  if (ok) useUiStore.getState().queueCelebrations([{ type: 'item', ids: [item.id] }])
  return ok
}

/**
 * Shared fitting room. Tapping something you own puts it on; tapping something you do not own
 * tries it on without saving, and says how to get it.
 */
export function Dresser({ slots, stage, extra, onEquip }: {
  slots: CosmeticSlot[]; stage: (trial: Item | null, popKey: number) => ReactNode; extra?: (slot: CosmeticSlot) => ReactNode; onEquip?: (i: Item) => void
}) {
  const [slot, setSlot] = useState(slots[0])
  const [trial, setTrial] = useState<Item | null>(null)
  const [pop, setPop] = useState(0)
  const s = useGameStore()
  const on = equipped(s, slot)
  const tabs = useRef<HTMLDivElement>(null)
  const balance = coinBalance(s)
  const isNew = s.fresh.map((f) => f.split(':')[0])

  // the "New" mark clears once the tab has been looked at and left
  useEffect(() => () => { const g = useGameStore.getState(); const seen = g.fresh.filter((f) => f.startsWith(`${slot}:`)); if (seen.length) g.clearFresh(seen) }, [slot])
  // a purchase or unlock turns the item you were trying on into one you are wearing
  useEffect(() => { if (trial && owns(s, trial.id)) { s.equip(trial.slot, trial.key); setTrial(null); setPop((n) => n + 1) } }, [trial, s])

  const choose = (i: Item) => {
    haptic(8)
    if (!owns(s, i.id)) { setTrial(trial?.id === i.id ? null : i); return }
    setTrial(null); s.equip(i.slot, i.key); setPop((n) => n + 1); onEquip?.(i)
  }
  const price = trial?.unlock.kind === 'shop' ? trial.unlock.coins : 0
  return (
    <>
      {stage(trial, pop)}
      <div ref={tabs} role="tablist" aria-label="Slots" className="hscroll -mx-4 mt-3 flex gap-1 px-4">
        {slots.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={slot === k} onClick={() => { setSlot(k); setTrial(null) }}
            className={`press relative h-11 shrink-0 px-3 text-[0.875rem] font-semibold ${slot === k ? 'text-ink' : 'text-ink3'}`}>
            {SLOT_LABEL[k]}{isNew.includes(k) && <span className="absolute right-1 top-2 h-2 w-2 rounded-full bg-gold" />}
            {slot === k && <span className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-violet-soft" />}
          </button>
        ))}
      </div>
      <div className="min-h-[76px] py-2" aria-live="polite">
        {trial ? (
          <div className="flex min-h-[60px] items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">{trial.name} <span className="text-[0.75rem] font-medium capitalize" style={{ color: RARITY_COLOR[trial.rarity] }}>{trial.rarity}</span></p>
              <p className="text-[0.8125rem] text-ink2">{price ? (balance >= price ? 'Trying it on.' : `${price - balance} more coins to go.`) : `${unlockHint(trial)} to earn it.`}</p>
            </div>
            {price > 0 && <Button disabled={balance < price} className="whitespace-nowrap" onClick={() => purchase(trial)}>Buy for {price}</Button>}
          </div>
        ) : extra?.(slot) ?? <p className="flex min-h-[60px] items-center text-[0.8125rem] text-ink3">Tap to wear. Locked items can be tried on too.</p>}
      </div>
      <div className="grid grid-cols-3 gap-2 min-[440px]:grid-cols-4">
        {OPTIONAL_SLOTS.includes(slot) && (
          <button type="button" aria-pressed={!on} aria-label={`No ${SLOT_LABEL[slot].toLowerCase()} item`} onClick={() => { setTrial(null); s.equip(slot, '') }}
            className={`press flex h-[122px] flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed text-[0.75rem] font-semibold ${on ? 'border-line-strong text-ink3' : 'border-violet-soft text-ink'}`}><X size={22} />Nothing</button>
        )}
        {itemsIn(slot).map((i) => <ItemTile key={i.id} item={i} on={!trial && on === i.key} selected={trial?.id === i.id} onClick={() => choose(i)} />)}
      </div>
    </>
  )
}
