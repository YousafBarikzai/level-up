import { useNavigate } from 'react-router-dom'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { ItemPreview } from '../../components/ui/ItemPreview'
import { MyNova } from '../../components/fx/Nova'
import { MyShip } from '../../components/ship/Ship'
import { Coin } from '../../components/ui/PlayerParts'
import { equipped, NOVA_SLOTS, SHIP_SLOTS, OPTIONAL_SLOTS, owns, RARITY_COLOR, SLOT_LABEL, unlockHint, DEFAULT_LOADOUT, type Item } from '../../domain/items'
import { coinBalance } from '../../domain/coins'
import { useGameStore } from '../../store/useGameStore'
import { purchase } from './Dresser'

export function ItemSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const s = useGameStore()
  const nav = useNavigate()
  const mine = owns(s, item.id), on = equipped(s, item.slot) === item.key
  const nova = NOVA_SLOTS.includes(item.slot), ship = SHIP_SLOTS.includes(item.slot)
  const price = item.unlock.kind === 'shop' ? item.unlock.coins : 0
  const bal = coinBalance(s)
  const removable = OPTIONAL_SLOTS.includes(item.slot) || DEFAULT_LOADOUT[item.slot] !== item.key
  const footer = mine
    ? <div className="flex gap-3">
        <Button variant="secondary" size="lg" className="flex-1" onClick={() => { onClose(); nav(nova ? '/nova' : ship ? '/hangar' : '/studio') }}>{nova ? 'Wardrobe' : ship ? 'Hangar' : 'Studio'}</Button>
        {(!on || removable) && <Button size="lg" className="flex-1" onClick={() => { s.equip(item.slot, on ? DEFAULT_LOADOUT[item.slot] : item.key); onClose() }}>{on ? 'Take off' : 'Equip'}</Button>}
      </div>
    : price ? <Button size="lg" full disabled={bal < price} onClick={() => { if (purchase(item)) onClose() }}>{bal < price ? `${price - bal} more coins needed` : `Buy for ${price} coins`}</Button>
      : <Button size="lg" full variant="secondary" onClick={onClose}>Got it</Button>
  return (
    <Sheet open onClose={onClose} title={item.name} footer={footer}>
      <div className="flex h-[190px] items-center justify-center overflow-hidden rounded-[18px]" style={{ background: `radial-gradient(60% 70% at 50% 55%, ${RARITY_COLOR[item.rarity]}33, transparent 75%)` }}>
        {nova ? <MyNova size={168} over={{ [item.slot === 'nova' ? 'skin' : item.slot]: item.key }} /> : ship ? <MyShip size={138} thrust="full" shieldOn={item.slot === 'shield'} over={{ [item.slot]: item.key }} /> : <ItemPreview item={item} size={150} />}
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.875rem] text-ink2">
        <span className="font-semibold capitalize" style={{ color: RARITY_COLOR[item.rarity] }}>{item.rarity}</span><span>{SLOT_LABEL[item.slot]}</span><span>{item.collection} collection</span>
      </p>
      <p className="mt-2 pb-2">{mine ? <span className="text-emerald">In your collection.</span> : price ? <span className="num inline-flex items-center gap-1.5 font-bold text-gold"><Coin />{price}</span> : `To earn it: ${unlockHint(item).charAt(0).toLowerCase()}${unlockHint(item).slice(1)}.`}</p>
    </Sheet>
  )
}
