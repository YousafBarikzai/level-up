import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowUp, Check, Lock, Pencil } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { Button, Field, inputCls } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { Icon } from '../../components/ui/Icon'
import { Coin } from '../../components/ui/PlayerParts'
import { Ship, useShipLook } from '../../components/ship/Ship'
import { LiveNova } from '../../components/fx/Nova'
import { Balance, CollectionNav } from '../nova/CollectionNav'
import { Dresser } from '../nova/Dresser'
import { ShipBay } from './ShipBay'
import { MARK, maxMark, nextShipClass, shipClass, SHIP_CLASSES, SYSTEMS, systemByKey, upgradeCost } from '../../domain/ship'
import { regionViews } from '../../domain/map'
import { coinBalance } from '../../domain/coins'
import { SHIP_SLOTS } from '../../domain/items'
import { NOVA_LINES } from '../../domain/cosmetics'
import { levelFromXp } from '../../domain/levels'
import { totalXp } from '../../domain/progress'
import type { ShipSystem } from '../../domain/types'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore, type NovaMood } from '../../store/useUiStore'

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
/** where each system's label floats, and the spot on the hull it points at (360 x 380 bay) */
const SPOTS: Record<ShipSystem, { cls: string; line: string }> = {
  cockpit: { cls: 'right-2 top-3', line: 'M262 34 L214 34 L186 112' },
  shield: { cls: 'left-2 top-3', line: 'M98 34 L128 34 L146 76' },
  wings: { cls: 'left-2 bottom-[92px]', line: 'M60 262 L60 232 L112 182' },
  engine: { cls: 'right-2 bottom-[92px]', line: 'M298 262 L240 262 L190 232' },
}

export function HangarScreen() {
  const s = useGameStore()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const queue = useUiStore((u) => u.queueCelebrations)
  const react = useUiStore((u) => u.novaReact)
  const nova = useUiStore((u) => u.nova)
  const want = params.get('s') as ShipSystem | null
  const [sys, setSys] = useState<ShipSystem>(want && want in systemByKey ? want : 'engine')
  const [mode, setMode] = useState<'upgrade' | 'look'>('upgrade')
  const [naming, setNaming] = useState(false)
  const level = levelFromXp(totalXp(s)).level
  const cls = shipClass(level), coins = coinBalance(s)
  const cheer = (l: string[]) => react(pick<NovaMood>(['happy', 'love', 'proud']), pick(l), 2600)
  const upgrade = (k: ShipSystem) => { const mark = s.upgradeShip(k); if (mark) { queue([{ type: 'refit', system: k, mark }]); react('proud', pick(NOVA_LINES.refit), 9000) } }
  const launch = () => { queue([{ type: 'launch' }]); nav('/') }

  return (
    <Screen title="Hangar" right={<Balance />}>
      <CollectionNav />
      <div className="-mt-1 flex items-center justify-between gap-3 px-1"><div role="tablist" aria-label="Work on" className="flex gap-5">
        {([['upgrade', 'Upgrade'], ['look', 'Customise']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`press h-11 border-b-2 font-semibold ${mode === k ? 'border-violet text-ink' : 'border-transparent text-ink2'}`}>{l}</button>)}</div>
        <button type="button" onClick={() => setNaming(true)} aria-label={`Rename ${s.ship.name}`} className="press flex min-h-11 min-w-0 items-center gap-2 text-right"><span className="min-w-0"><span className="block truncate text-[0.9375rem] font-bold leading-tight">{s.ship.name}</span><span className="num block text-[0.75rem] font-semibold leading-tight text-gold">{cls.name} class</span></span><Pencil size={14} className="shrink-0 text-ink2" /></button>
      </div>
      {mode === 'upgrade' ? (
        <>
          <div className="mt-3">
            <ShipBay shieldOn={sys === 'shield'} onRev={() => cheer(NOVA_LINES.ship)}>
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 360 380" preserveAspectRatio="none" aria-hidden="true">{SYSTEMS.map((d) => <path key={d.key} d={SPOTS[d.key].line} fill="none" stroke={sys === d.key ? '#F5C451' : '#fff'} strokeOpacity={sys === d.key ? 1 : 0.28} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />)}</svg>
              <div role="group" aria-label="Ship systems">
                {SYSTEMS.map((d) => { const cost = upgradeCost(s, d.key), can = cost !== null && cost <= coins; return (
                  <button key={d.key} type="button" aria-pressed={sys === d.key} aria-label={`${d.name}, Mark ${MARK[s.ship[d.key]]}${can ? ', upgrade available' : ''}`} onClick={() => setSys(d.key)}
                    className={`press absolute flex h-11 items-center gap-1.5 rounded-[12px] px-3 text-[0.8125rem] font-semibold ${SPOTS[d.key].cls} ${sys === d.key ? 'bg-gold text-bg' : 'bg-[#0a0f22e6] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]'}`}>
                    {d.name}<span className="num">{MARK[s.ship[d.key]]}</span>{can && <ArrowUp size={15} strokeWidth={3} className={sys === d.key ? '' : 'text-emerald'} />}
                  </button>) })}
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-end gap-1 px-2 pb-2">
                <LiveNova size={74} />
                <div className="min-w-0 flex-1 pb-2" aria-live="polite">{nova.line ? <p key={nova.key} className="w-fit rounded-[12px] bg-[#F4F5FF] px-3 py-1.5 text-[0.8125rem] font-semibold leading-snug text-[#1a1d33]">{nova.line}</p>
                  : null}</div>
                <Button data-tour="launch" className="mb-1" onClick={launch}>Launch</Button>
              </div>
            </ShipBay>
          </div>
          <SystemPanel k={sys} onUpgrade={() => upgrade(sys)} />
          <Classes level={level} />
        </>
      ) : (
        <div className="mt-3">
          <Dresser key="ship" slots={SHIP_SLOTS} onEquip={() => cheer(NOVA_LINES.ship)} extra={(slot) => (slot === 'paint' ? <PaintMixer /> : null)}
            stage={(trial, pop) => <div className="sticky top-0 z-20 shadow-[0_10px_24px_rgba(5,7,16,.85)]"><ShipBay className="h-[min(270px,36dvh)] min-h-[220px]" size={150} pop={pop} shieldOn over={trial ? { [trial.slot]: trial.key } : undefined} /></div>} />
        </div>
      )}
      {naming && <Rename onClose={() => setNaming(false)} />}
    </Screen>
  )
}

function SystemPanel({ k, onUpgrade }: { k: ShipSystem; onUpgrade: () => void }) {
  const s = useGameStore()
  const d = systemByKey[k], mark = s.ship[k], cost = upgradeCost(s, k), coins = coinBalance(s)
  const opens = k === 'engine' && cost !== null ? regionViews(s).filter((v) => !v.open && v.region.range === mark + 1).map((v) => (v.hidden ? 'an unknown signal' : v.region.name)) : []
  return (
    <section aria-label={d.name} className="mt-4">
      <div className="flex items-center gap-3">
        <Icon name={d.icon} size={26} className="text-gold" strokeWidth={1.8} />
        <div className="min-w-0 flex-1"><h2 className="text-[1.125rem] font-bold leading-tight">{d.name} <span className="num">Mark {MARK[mark]}</span></h2><p className="text-[0.8125rem] text-ink2">{d.does}</p></div>
        <span className="flex gap-1" role="img" aria-label={`Mark ${mark} of ${maxMark(k)}`}>{Array.from({ length: maxMark(k) }, (_, i) => <span key={i} className={`h-4 w-2 rounded-[2px] ${i < mark ? 'bg-gold' : 'bg-white/14'}`} />)}</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-[14px] bg-line text-[0.875rem]">
        <div className="bg-s1 px-4 py-3"><dt className="text-ink3">Now</dt><dd className="mt-0.5 font-semibold">{d.effect(d.value[mark - 1])}</dd></div>
        <div className="bg-s1 px-4 py-3"><dt className="text-ink3">{cost === null ? 'Next' : `Mark ${MARK[mark + 1]}`}</dt><dd className={`mt-0.5 font-semibold ${cost === null ? '' : 'text-emerald'}`}>{cost === null ? 'As good as it gets' : d.effect(d.value[mark])}</dd></div>
      </dl>
      {opens.length > 0 && <p className="mt-2.5 text-[0.875rem] text-ink2">Puts <b className="text-ink">{opens.join(', ')}</b> in range.</p>}
      {cost !== null && <Button size="lg" full className="mt-3" data-tour="upgrade" disabled={coins < cost} onClick={onUpgrade}>{coins < cost ? <>{cost - coins} more coins for Mark {MARK[mark + 1]}</> : <>Upgrade to Mark {MARK[mark + 1]} <span className="num ml-1 inline-flex items-center gap-1"><Coin size={16} />{cost}</span></>}</Button>}
    </section>
  )
}

function Classes({ level }: { level: number }) {
  const look = useShipLook()
  const next = nextShipClass(level)
  return (
    <section aria-label="Ship classes" className="mt-8">
      <h2 className="text-[1.0625rem] font-bold">Ship class</h2>
      <p className="mb-2 text-[0.8125rem] text-ink2">{next ? `The hull rebuilds itself at level ${next.from}. You are level ${level}.` : 'The finest class there is.'}</p>
      <ol className="grid grid-cols-3 gap-2">
        {SHIP_CLASSES.map((c) => { const got = level >= c.from; return (
          <li key={c.cls} className="flex flex-col items-center rounded-[14px] bg-s1 pb-2.5 pt-2">
            <span className="still" style={got ? undefined : { filter: 'brightness(.22) saturate(.3)' }}><Ship size={66} look={{ ...look, cls: c.cls }} thrust="off" label={`${c.name} class`} /></span>
            <span className={`text-[0.8125rem] font-semibold ${shipClass(level).cls === c.cls ? 'text-gold' : got ? '' : 'text-ink3'}`}>{c.name}</span>
            <span className="num flex items-center gap-1 text-[0.75rem] text-ink3">{got ? <Check size={11} strokeWidth={3} className="text-emerald" /> : <Lock size={10} />}Lv {c.from}</span>
          </li>) })}
      </ol>
    </section>
  )
}

const MIX = { hull: '#7C5CFF', trim: '#FFE9A8', glow: '#8CF7D6' }
function PaintMixer() {
  const c = useGameStore((s) => s.ship.colors) ?? MIX
  const on = useGameStore((s) => s.cosmetics.paint === 'custom')
  const set = useGameStore((s) => s.setShipColors)
  return (
    <div className="flex min-h-[60px] items-center gap-4">
      <p className="flex-1 text-[0.8125rem] text-ink2">{on ? 'Flying your own paint.' : 'Mix your own paint.'}</p>
      {([['hull', 'Hull'], ['trim', 'Trim'], ['glow', 'Lights']] as const).map(([k, l]) => (
        <label key={k} className="flex flex-col items-center gap-1 text-[0.75rem] font-medium text-ink2"><input type="color" value={c[k]} onChange={(e) => set({ ...c, [k]: e.target.value })} className="colour-dot h-11 w-11 cursor-pointer" />{l}</label>
      ))}
    </div>
  )
}

function Rename({ onClose }: { onClose: () => void }) {
  const [v, setV] = useState(useGameStore.getState().ship.name)
  const save = () => { useGameStore.getState().renameShip(v); onClose() }
  return <Sheet open onClose={onClose} title="Name your ship" footer={<Button size="lg" full onClick={save}>Save name</Button>}><Field label="Ship name">{(id) => <input id={id} className={inputCls} value={v} maxLength={20} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />}</Field></Sheet>
}
