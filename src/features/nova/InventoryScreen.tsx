import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Button, Chip } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { BossArt } from '../../components/ui/BossArt'
import { MyNova } from '../../components/fx/Nova'
import { Balance, CollectionNav } from './CollectionNav'
import { ItemTile } from './ItemTile'
import { ItemSheet } from './ItemSheet'
import { COLLECTIONS, equipped, ITEMS, NOVA_SLOTS, owns, SHIP_SLOTS, RARITY_COLOR, type Item, type Rarity } from '../../domain/items'
import { defeatedBossIds } from '../../domain/bosses'
import { completedCampaignIds } from '../../domain/campaigns'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'
import { wonChallenges } from '../../domain/challenges'
import { useGameStore } from '../../store/useGameStore'

type Tab = 'all' | 'ship' | 'nova' | 'player' | 'trophies' | 'collections'
const TABS: { key: Tab; label: string }[] = [{ key: 'all', label: 'All' }, { key: 'ship', label: 'Ship' }, { key: 'nova', label: 'Nova' }, { key: 'player', label: 'Profile' }, { key: 'trophies', label: 'Trophies' }, { key: 'collections', label: 'Collections' }]
const RANK: Record<Rarity, number> = { legendary: 0, epic: 1, rare: 2, common: 3 }

export function InventoryScreen() {
  const s = useGameStore()
  const nav = useNavigate()
  const [tab, setTab] = useState<Tab>('all')
  const [open, setOpen] = useState<Item | null>(null)
  // seen once this screen closes
  useEffect(() => () => useGameStore.getState().clearFresh(), [])
  const mine = ITEMS.filter((i) => i.unlock.kind !== 'free' && owns(s, i.id)).sort((a, b) => +s.fresh.includes(b.id) - +s.fresh.includes(a.id) || RANK[a.rarity] - RANK[b.rarity])
  const list = mine.filter((i) => tab === 'all' || tab === (SHIP_SLOTS.includes(i.slot) ? 'ship' : NOVA_SLOTS.includes(i.slot) ? 'nova' : 'player'))
  return (
    <Screen title="Items" right={<Balance />}>
      <CollectionNav />
      <div className="hscroll -mx-4 flex gap-2 px-4 pb-3" role="group" aria-label="Show">{TABS.map((t) => <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</Chip>)}</div>
      {tab === 'trophies' ? <Trophies /> : tab === 'collections' ? <Collections onOpen={setOpen} /> : list.length ? (
        <>
          <p className="mb-2 text-[0.8125rem] text-ink3"><span className="num">{list.length}</span> {list.length === 1 ? 'item' : 'items'}</p>
          <div className="grid grid-cols-3 gap-2 min-[440px]:grid-cols-4">{list.map((i) => <ItemTile key={i.id} item={i} on={equipped(s, i.slot) === i.key} onClick={() => setOpen(i)} />)}</div>
        </>
      ) : (
        <div className="flex flex-col items-center py-10 text-center"><MyNova size={110} mood="focused" /><p className="mt-3 font-semibold">Nothing in this pocket yet</p><p className="mt-1 max-w-[32ch] text-ink2">Items come from levels, streaks, bosses, campaigns and the shop.</p><Button className="mt-4" onClick={() => nav('/shop')}>Visit the shop</Button></div>
      )}
      {open && <ItemSheet item={open} onClose={() => setOpen(null)} />}
    </Screen>
  )
}

function Trophies() {
  const s = useGameStore()
  const bosses = defeatedBossIds(s).map((id) => s.bosses[id])
  const camps = completedCampaignIds(s).map((id) => s.campaigns[id]).filter(Boolean)
  const wins = wonChallenges(s)
  const ms = unlockedMilestones(s).map((id) => MILESTONES.find((m) => m.id === id)!).filter(Boolean)
  const shelves: { label: string; empty: string; items: { key: string; name: string; art: React.ReactNode }[] }[] = [
    { label: 'Bosses defeated', empty: 'Beat a boss and its likeness stands here.', items: bosses.map((b) => ({ key: b.id, name: b.name, art: <BossArt art={b.art} color={b.color} size={76} /> })) },
    { label: 'Campaigns finished', empty: 'Finish a campaign to plant its banner.', items: camps.map((c) => ({ key: c.id, name: c.title, art: <Banner icon={c.icon} color={c.color} /> })) },
    { label: 'Challenges completed', empty: 'Reach a challenge target to earn a cup.', items: wins.map((c) => ({ key: c.id, name: c.title, art: <span className="text-gold"><Icon name="Trophy" size={46} strokeWidth={1.4} /></span> })) },
    { label: 'Milestones', empty: 'Your first mission earns the first one.', items: ms.map((m) => ({ key: m.id, name: m.title, art: <Hex icon={m.icon} /> })) },
  ]
  return (
    <div className="space-y-7 pt-1">
      {shelves.map((sh) => (
        <section key={sh.label} aria-label={sh.label}>
          <h2 className="text-[1.0625rem] font-bold">{sh.label} {sh.items.length > 0 && <span className="num text-ink3">{sh.items.length}</span>}</h2>
          {sh.items.length ? (
            <ul className="hscroll -mx-4 mt-2 flex items-end gap-2 px-4" >
              {sh.items.map((t) => <li key={t.key} className="flex w-[92px] shrink-0 flex-col items-center"><span className="flex h-[84px] items-end justify-center">{t.art}</span><span className="mt-1 h-1.5 w-full rounded-full bg-s3" /><span className="mt-1.5 line-clamp-2 min-h-8 text-center text-[0.75rem] font-medium leading-tight text-ink2">{t.name}</span></li>)}
            </ul>
          ) : <p className="mt-1 text-[0.875rem] text-ink3">{sh.empty}</p>}
        </section>
      ))}
    </div>
  )
}
const Banner = ({ icon, color }: { icon: string; color: string }) => <span className="relative flex h-[74px] w-[52px] justify-center pt-3 text-white" style={{ background: color, clipPath: 'polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)' }}><Icon name={icon} size={26} style={{ color: '#0A0D18' }} /></span>
const Hex = ({ icon }: { icon: string }) => <span className="flex h-[58px] w-[52px] items-center justify-center bg-gold text-bg" style={{ clipPath: 'polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)' }}><Icon name={icon} size={24} /></span>

function Collections({ onOpen }: { onOpen: (i: Item) => void }) {
  const s = useGameStore()
  return (
    <ul className="rows">
      {COLLECTIONS.filter((c) => c !== 'Originals').map((c) => {
        const all = ITEMS.filter((i) => i.collection === c), got = all.filter((i) => owns(s, i.id))
        const full = got.length === all.length
        return (
          <li key={c} className="py-4">
            <div className="mb-2 flex items-baseline justify-between"><h2 className={`text-[1.0625rem] font-bold ${full ? 'text-gold' : ''}`}>{c}</h2><span className="num text-[0.8125rem] text-ink3">{got.length}/{all.length}</span></div>
            <div className="flex flex-wrap gap-1.5">
              {all.map((i) => { const has = owns(s, i.id); return (
                <button key={i.id} type="button" onClick={() => onOpen(i)} aria-label={`${i.name}, ${has ? 'owned' : 'not owned yet'}`} className="press flex h-11 items-center gap-2 rounded-full px-3 text-[0.75rem] font-medium" style={{ background: has ? `${RARITY_COLOR[i.rarity]}24` : 'var(--color-s1)', color: has ? 'var(--color-ink)' : 'var(--color-ink3)' }}>
                  <span className="h-2 w-2 rounded-full" style={has ? { background: RARITY_COLOR[i.rarity] } : { boxShadow: 'inset 0 0 0 1.5px var(--color-ink3)' }} />{i.name}
                </button>) })}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
