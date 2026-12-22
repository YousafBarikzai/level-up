import { Check, Lock } from 'lucide-react'
import { ItemPreview } from '../../components/ui/ItemPreview'
import { Coin } from '../../components/ui/PlayerParts'
import { RARITY_COLOR, owns, unlockHint, type Item } from '../../domain/items'
import { useGameStore } from '../../store/useGameStore'

/** One item in a grid. The coloured corner is its rarity. */
export function ItemTile({ item, on, selected, bright, onClick }: { item: Item; on?: boolean; selected?: boolean; /** show in full colour even when not owned yet */ bright?: boolean; onClick: () => void }) {
  const mine = useGameStore((s) => owns(s, item.id))
  const fresh = useGameStore((s) => s.fresh.includes(item.id))
  const c = RARITY_COLOR[item.rarity]
  return (
    <button type="button" onClick={onClick} aria-pressed={!!on}
      aria-label={`${item.name}, ${item.rarity}${on ? ', equipped' : mine ? ', owned' : `. ${unlockHint(item)}`}${fresh ? ', new' : ''}`}
      className="press relative flex h-[122px] w-full flex-col items-center overflow-hidden rounded-[14px] px-1 pb-2"
      style={{ background: on || selected ? 'var(--color-s3)' : 'var(--color-s1)', boxShadow: on ? 'inset 0 0 0 2px var(--color-violet-soft)' : selected ? 'inset 0 0 0 2px rgba(255,255,255,.35)' : undefined }}>
      <span aria-hidden="true" className="absolute left-0 top-0 h-5 w-5" style={{ background: c, clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} />
      <span className={`flex w-full flex-1 items-center justify-center overflow-hidden ${item.slot === 'fx' ? '' : 'still'}`} style={mine || bright ? undefined : { filter: 'saturate(.35) brightness(.72)' }} aria-hidden="true"><ItemPreview item={item} size={68} /></span>
      <span className="w-full truncate text-center text-[0.75rem] font-semibold">{item.name}</span>
      <span className="mt-0.5 flex h-4 items-center gap-1 text-[0.6875rem] text-ink3">
        {on ? <span className="flex items-center gap-0.5 font-semibold text-violet-soft"><Check size={12} strokeWidth={3} />On</span>
          : fresh ? <span className="font-bold text-gold">New</span>
            : mine ? 'Owned'
              : item.unlock.kind === 'shop' ? <span className="num flex items-center gap-1 font-bold text-gold"><Coin size={12} />{item.unlock.coins}</span>
                : <Lock size={12} />}
      </span>
    </button>
  )
}
