import { useState } from 'react'
import { Screen } from '../../components/ui/Screen'
import { MyNova } from '../../components/fx/Nova'
import { Coin } from '../../components/ui/PlayerParts'
import { Balance, CollectionNav } from './CollectionNav'
import { ItemTile } from './ItemTile'
import { ItemSheet } from './ItemSheet'
import { ITEMS, NOVA_SLOTS, owns, SHIP_SLOTS, type Item } from '../../domain/items'
import { coinBalance, COINS } from '../../domain/coins'
import { MISSION_COINS, missionCoins } from '../../domain/missions'
import { useGameStore } from '../../store/useGameStore'

const price = (i: Item) => (i.unlock.kind === 'shop' ? i.unlock.coins : 0)

/** Coins only, no money and nothing random: every item, its price and its look are always visible. */
export function ShopScreen() {
  const s = useGameStore()
  const [open, setOpen] = useState<Item | null>(null)
  const bal = coinBalance(s)
  const stock = ITEMS.filter((i) => i.unlock.kind === 'shop').sort((a, b) => price(a) - price(b))
  const left = stock.filter((i) => !owns(s, i.id))
  const groups: [string, Item[]][] = [['For your ship', left.filter((i) => SHIP_SLOTS.includes(i.slot))], ['For Nova', left.filter((i) => NOVA_SLOTS.includes(i.slot))], ['For your profile', left.filter((i) => !NOVA_SLOTS.includes(i.slot) && !SHIP_SLOTS.includes(i.slot))]]
  const next = left.find((i) => price(i) > bal)
  const can = left.filter((i) => price(i) <= bal).length
  return (
    <Screen title="Shop" right={<Balance />}>
      <CollectionNav />
      <div className="flex items-center gap-4 pb-1">
        <MyNova size={84} mood={can ? 'love' : 'wink'} />
        <p className="flex-1 text-ink2">{!left.length ? <><b className="text-ink">You cleared the shelves.</b> Everything here is yours.</> : can ? <><b className="text-ink">You can afford {can} {can === 1 ? 'item' : 'items'}.</b> Take your time, nothing here ever sells out.</> : <><b className="text-ink">{next ? `${price(next) - bal} coins to ${next.name}.` : ''}</b> A few missions will do it.</>}</p>
      </div>
      {groups.filter(([, l]) => l.length).map(([label, list]) => (
        <section key={label} aria-label={label} className="mt-5">
          <h2 className="mb-2 text-[1.0625rem] font-bold">{label}</h2>
          <div className="grid grid-cols-3 gap-2 min-[440px]:grid-cols-4">{list.map((i) => <ItemTile key={i.id} bright item={i} onClick={() => setOpen(i)} />)}</div>
        </section>
      ))}
      <section aria-label="Earning coins" className="mt-8">
        <h2 className="mb-1 text-[1.0625rem] font-bold">Earning coins</h2>
        <ul className="rows text-[0.875rem]">
          {([['A mission, by difficulty', `1 to ${COINS.perCompletionCap}`], ['A daily mission on the board', missionCoins(s)], ['A weekly goal', MISSION_COINS.weekly], ['A milestone', COINS.milestone], ['A finished campaign', COINS.campaign], ['A skill tree node', COINS.node]] as const).map(([l, v]) => (
            <li key={l} className="flex min-h-11 items-center justify-between"><span className="text-ink2">{l}</span><span className="num flex items-center gap-1.5 font-bold text-gold"><Coin size={14} />{v}</span></li>
          ))}
        </ul>
        <p className="mt-3 text-[0.8125rem] text-ink3">Coins are earned, never sold. Spending them does not touch your XP or level.</p>
      </section>
      {open && <ItemSheet item={open} onClose={() => setOpen(null)} />}
    </Screen>
  )
}
