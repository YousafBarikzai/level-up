import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Check, Compass, Lock, Swords, Route as RouteIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { IconButton, Button } from '../../components/ui/primitives'
import { ArrowLeft } from 'lucide-react'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { MyNova } from '../../components/fx/Nova'
import { regionViews, type RegionView } from '../../domain/map'
import { BOSS_TEMPLATES } from '../../domain/bosses'
import { CAMPAIGN_TEMPLATES } from '../../domain/campaigns'
import { categoryByKey } from '../../domain/library'
import { ITEMS } from '../../domain/items'
import { Icon } from '../../components/ui/Icon'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { haptic } from '../../hooks/useFeedback'
import { AscentBar } from '../../components/ui/Progress'

const BAND = 226, PAD_TOP = 96

/** The world, from Lantern Camp at the bottom to Dawn Summit at the top. */
export function MapScreen() {
  const s = useGameStore()
  const nav = useNavigate()
  const reduced = useReducedMotion()
  const views = regionViews(s)
  const hereIdx = Math.max(0, views.findIndex((v) => v.region.key === s.mapAt))
  const [sel, setSel] = useState(hereIdx)
  const [walk, setWalk] = useState<number[]>([hereIdx])
  const scroller = useRef<HTMLDivElement>(null)
  const n = views.length
  const H = n * BAND + PAD_TOP
  const y = (i: number) => PAD_TOP + (n - 1 - i) * BAND + BAND * 0.56
  const v = views[sel]
  const openTo = views.filter((r) => r.open).length - 1
  const d = (to: number) => views.slice(0, to + 1).map((r, i) => { const x = r.region.x; if (!i) return `M${x} ${y(0)}`; const x0 = views[i - 1].region.x; return `C${x0} ${y(i - 1) - BAND * 0.5} ${x} ${y(i) + BAND * 0.5} ${x} ${y(i)}` }).join(' ')

  const centre = (i: number, smooth = true) => scroller.current?.scrollTo({ top: y(i) - (scroller.current.clientHeight * 0.36), behavior: smooth && !reduced ? 'smooth' : 'auto' })
  useEffect(() => { centre(hereIdx, false) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const select = (i: number) => { setSel(i); centre(i); haptic(6) }
  const travel = (i: number) => {
    const from = hereIdx, step = i > from ? 1 : -1
    const path = [from]; for (let k = from; k !== i;) path.push(k += step)
    setWalk(path); s.travel(views[i].region.key); centre(i); haptic([10, 80, 10])
  }
  const last = walk[walk.length - 1]
  const dur = Math.min(3.2, 0.9 * (walk.length - 1))

  return (
    <div className="screen-in relative flex min-h-0 flex-1 flex-col">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center gap-1 bg-gradient-to-b from-[#05070f] via-[#05070f]/80 to-transparent px-3 pb-8 pt-[calc(var(--sat)+8px)]">
        <IconButton label="Back" className="!text-ink" onClick={() => nav('/')}><ArrowLeft size={22} /></IconButton>
        <h1 className="flex-1 text-[1.25rem] font-bold">Adventure map</h1>
        <span className="num pr-2 text-[0.8125rem] font-semibold">{views.filter((r) => r.charted).length} of {n} charted</span>
      </header>
      <main ref={scroller} className="scroll-area relative min-h-0 flex-1" style={{ background: sceneGround('camp') }}>
        <div className="relative" style={{ height: H + 330 }}>
          {views.map((r, i) => (
            <div key={r.region.key} aria-hidden="true" className={`absolute inset-x-0 overflow-hidden ${Math.abs(i - sel) > 1 ? 'still' : ''}`}
              style={{ top: PAD_TOP + (n - 1 - i) * BAND - 46, height: BAND + 92, contentVisibility: 'auto', containIntrinsicSize: `auto ${BAND + 92}px`, maskImage: 'linear-gradient(180deg, transparent, #000 24%, #000 78%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 24%, #000 78%, transparent)', filter: r.open ? undefined : 'saturate(.15) brightness(.42)' }}>
              <Scene name={r.region.key} drift={false} />
              {!r.open && <div className="map-fog absolute inset-x-[-15%] inset-y-0" style={{ background: 'radial-gradient(40% 30% at 25% 60%, rgba(190,200,230,.28), transparent 70%), radial-gradient(46% 26% at 72% 42%, rgba(190,200,230,.22), transparent 70%)' }} />}
            </div>
          ))}
          <svg className="absolute inset-x-0 top-0 w-full" height={H} viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={d(n - 1)} fill="none" stroke="#000" strokeOpacity=".4" strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d={d(n - 1)} fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {openTo > 0 && <path d={d(openTo)} fill="none" stroke="#FFE3A0" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
          </svg>
          <ol>
            {views.map((r, i) => <li key={r.region.key} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${r.region.x}%`, top: y(i) }}><Pin r={r} on={sel === i} onClick={() => select(i)} /></li>)}
          </ol>
          <motion.div aria-hidden="true" className="pointer-events-none absolute z-10" style={{ marginLeft: -39, marginTop: -112 }} initial={false}
            animate={{ left: walk.map((i) => `${views[i].region.x}%`), top: walk.map((i) => y(i)) }} transition={{ duration: reduced || walk.length < 2 ? 0 : dur, ease: 'easeInOut' }} key={last}>
            <MyNova size={78} mood="happy" />
          </motion.div>
        </div>
      </main>
      <RegionPanel v={v} here={sel === hereIdx} onTravel={() => travel(sel)} />
    </div>
  )
}

function Pin({ r, on, onClick }: { r: RegionView; on: boolean; onClick: () => void }) {
  const { region, open, charted, pct } = r
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={`${region.name}, ${charted ? 'charted' : open ? `${Math.round(pct * 100)} percent explored` : `opens at level ${region.level}`}`} className="press flex w-[150px] flex-col items-center">
      <svg viewBox="0 0 64 64" className="h-16 w-16" aria-hidden="true" style={{ overflow: 'visible' }}>
        {on && <circle className="nv-pulse" cx="32" cy="32" r="33" fill={region.hue} fillOpacity=".3" />}
        <circle cx="32" cy="32" r="25" fill="#0A0D18" fillOpacity=".88" stroke="rgba(255,255,255,.25)" strokeWidth="4" />
        {open && <circle cx="32" cy="32" r="25" fill="none" stroke={charted ? '#F5C451' : region.hue} strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={`${Math.max(0.02, pct)} 1`} transform="rotate(-90 32 32)" />}
      </svg>
      <span className="absolute top-[20px]" style={{ color: charted ? '#F5C451' : open ? region.hue : '#8A91AE' }}>{charted ? <Check size={24} strokeWidth={3} /> : open ? <Compass size={24} /> : <Lock size={20} />}</span>
      <span className="-mt-0.5 rounded-full bg-black/60 px-2.5 py-0.5 text-[0.8125rem] font-bold">{open ? region.name : `Level ${region.level}`}</span>
    </button>
  )
}

function RegionPanel({ v, here, onTravel }: { v: RegionView; here: boolean; onTravel: () => void }) {
  const nav = useNavigate()
  const { region, open, tasks, charted } = v
  const boss = BOSS_TEMPLATES.find((b) => b.key === region.boss)
  const camp = CAMPAIGN_TEMPLATES.find((c) => c.key === region.campaign)
  const loot = ITEMS.filter((i) => i.unlock.kind === 'region' && i.unlock.key === region.key)
  return (
    <section aria-label={region.name} aria-live="polite" className="facet absolute inset-x-3 z-20" style={{ bottom: 12, ['--facet-line' as string]: charted ? 'var(--color-gold)' : region.hue }}>
      <div className="p-4 pl-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.125rem] font-bold leading-tight">{region.name} <span className="text-[0.8125rem] font-semibold" style={{ color: region.hue }}>{region.stage}</span></h2>
            <p className="mt-0.5 text-[0.8125rem] text-ink2">{region.line}</p>
          </div>
          {open && (here ? <span className="pt-0.5 text-[0.8125rem] font-semibold text-emerald">You are here</span> : <Button data-tour="travel" className="!h-11" onClick={onTravel}>Travel</Button>)}
        </div>
        {open ? (
          <>
            <ul className="mt-3 space-y-1.5">
              {tasks.map((t) => <li key={t.label} className="flex items-center gap-2.5 text-[0.8125rem]"><span className={`flex-1 ${t.done ? 'text-ink3 line-through' : ''}`}>{t.label}</span><span className="w-20"><AscentBar size="sm" value={t.current / t.target} color={t.done ? 'var(--color-emerald)' : region.hue} label={`${t.label}, ${t.current} of ${t.target}`} /></span><span className="num w-12 text-right text-ink3">{t.current}/{t.target}</span></li>)}
            </ul>
            <div className="hscroll -mx-1 mt-3 flex gap-2 px-1">
              {region.cats.slice(0, 3).map((c) => <Go key={c} onClick={() => nav(`/discover?c=${c}`)}><Icon name={categoryByKey[c].skill.icon} size={15} style={{ color: categoryByKey[c].color }} />{categoryByKey[c].short} quests</Go>)}
              {boss && <Go onClick={() => nav('/bosses')}><Swords size={15} style={{ color: boss.color }} />{boss.name}</Go>}
              {camp && <Go onClick={() => nav('/campaigns')}><RouteIcon size={15} style={{ color: camp.color }} />{camp.title}</Go>}
            </div>
          </>
        ) : <p className="mt-2 text-[0.875rem]">Opens at <span className="num font-bold text-gold">level {region.level}</span>.</p>}
        {loot.length > 0 && !charted && <p className="mt-2.5 text-[0.75rem] text-ink3">Chart it to earn {loot.map((l) => l.name).join(' and ')}.</p>}
      </div>
    </section>
  )
}
const Go = ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => <button type="button" onClick={onClick} className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-s2 px-3.5 text-[0.8125rem] font-semibold">{children}</button>
