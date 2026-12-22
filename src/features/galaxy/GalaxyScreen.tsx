import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Lock, ZoomIn, ZoomOut } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/primitives'
import { AscentBar } from '../../components/ui/Progress'
import { Place, Stars } from '../../components/space/Place'
import { MyShip } from '../../components/ship/Ship'
import { regionByKey, regionViews, REGIONS, ROUTES, type RegionView } from '../../domain/map'
import { BOSS_TEMPLATES } from '../../domain/bosses'
import { ITEMS } from '../../domain/items'
import { coinsForRange } from '../../domain/objective'
import { coinBalance } from '../../domain/coins'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { haptic } from '../../hooks/useFeedback'
import { voyageTo } from './voyage'

const W = 760, H = 1360, NEAR = 0.82

/** The galaxy: drag to look around, tap a destination, fly there. */
export function GalaxyScreen() {
  const s = useGameStore()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const reduced = useReducedMotion()
  const views = regionViews(s)
  const by = (k: string) => views.find((v) => v.region.key === k)!
  const here = regionByKey.has(s.mapAt) ? s.mapAt : 'camp'
  const [sel, setSel] = useState(() => { const g = params.get('go'); return g && regionByKey.has(g) ? g : here })
  const [far, setFar] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0.4)
  const z = far ? fit : NEAR
  const v = by(sel), ship = regionByKey.get(here)!, to = v.region

  const centre = (key: string, smooth: boolean, zoom = z) => {
    const b = box.current, r = regionByKey.get(key)!
    if (b) b.scrollTo({ left: r.x * zoom - b.clientWidth / 2, top: r.y * zoom - b.clientHeight * 0.34, behavior: smooth && !reduced ? 'smooth' : 'auto' })
  }
  useEffect(() => { const b = box.current; if (b) setFit(Math.min(b.clientWidth / W, (b.clientHeight - 210) / H)) }, [])
  useEffect(() => { centre(sel, false) }, [far]) // eslint-disable-line react-hooks/exhaustive-deps
  const select = (key: string) => { setSel(key); haptic(6); if (!far) centre(key, true) }

  const angle = sel === here ? 0 : (Math.atan2(to.x - ship.x, -(to.y - ship.y)) * 180) / Math.PI
  const land = () => { if (sel === here) { nav(`/map/${sel}`); return } if (voyageTo(sel)) nav(`/map/${sel}`) }
  const charted = views.filter((r) => r.charted).length

  return (
    <div className="screen-in relative flex min-h-0 flex-1 flex-col">
      <Stars hue={v.hidden ? '#6F4FF5' : to.hue} hue2="#6F4FF5" />
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-gradient-to-b from-[#05070f] via-[#05070f]/70 to-transparent px-4 pb-8 pt-[calc(var(--sat)+8px)]">
          <h1 className="flex-1 text-[1.25rem] font-bold">Galaxy</h1>
          <span className="num text-[0.8125rem] font-semibold">{views.filter((r) => r.open).length} of {views.length} found{charted > 0 && <span className="text-gold">, {charted} charted</span>}</span>
          <IconButton label={far ? 'Zoom in' : 'See the whole galaxy'} className="pointer-events-auto !text-ink" onClick={() => setFar(!far)}>{far ? <ZoomIn size={21} /> : <ZoomOut size={21} />}</IconButton>
        </header>
        <div ref={box} className="galaxy absolute inset-0 overflow-auto overscroll-contain">
          <div className="relative mx-auto" style={{ width: W * z, height: H * z + (far ? 210 : 330) }}>
            <div aria-hidden="true" className="absolute inset-0" style={{ background: REGIONS.filter((r) => by(r.key).open).map((r) => `radial-gradient(${(230 * z).toFixed(0)}px at ${(r.x * z).toFixed(0)}px ${(r.y * z).toFixed(0)}px, ${r.hue}2b, transparent)`).join(',') || undefined }} />
            <svg className="absolute left-0 top-0" width={W * z} height={H * z} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {ROUTES.map(([a, b]) => { const p = regionByKey.get(a)!, q = regionByKey.get(b)!, both = by(a).open && by(b).open, one = by(a).open || by(b).open; return <path key={a + b} d={`M${p.x} ${p.y} Q${(p.x + q.x) / 2 + (q.y - p.y) * 0.12} ${(p.y + q.y) / 2 - (q.x - p.x) * 0.12} ${q.x} ${q.y}`} fill="none" stroke={both ? '#FFE3A0' : '#fff'} strokeOpacity={both ? 0.75 : one ? 0.3 : 0.12} strokeWidth={both ? 2.6 : 2.2} strokeDasharray={both ? undefined : '1.5 9'} strokeLinecap="round" /> })}
              {sel !== here && <path className="gx-course" d={`M${ship.x} ${ship.y} L${to.x} ${to.y}`} stroke={v.open || v.ready ? '#8CF7D6' : '#FF9AA5'} strokeWidth="3" strokeDasharray="10 9" strokeLinecap="round" />}
            </svg>
            <ol>
              {views.map((r) => <li key={r.region.key} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: r.region.x * z, top: r.region.y * z }}><Pin r={r} z={z} far={far} on={sel === r.region.key} onClick={() => select(r.region.key)} /></li>)}
            </ol>
            <div aria-hidden="true" className="pointer-events-none absolute z-10" style={{ left: (ship.x + ship.size * 0.46) * z - (far ? 14 : 26), top: (ship.y - ship.size * 0.42) * z - (far ? 18 : 33) }}>
              <div style={{ transform: `rotate(${angle.toFixed(0)}deg)`, transition: 'transform .7s var(--ease-out)' }}><MyShip size={far ? 28 : 52} /></div>
            </div>
          </div>
        </div>
        <Panel v={v} here={sel === here} onLand={land} />
      </main>
    </div>
  )
}

function Pin({ r, z, far, on, onClick }: { r: RegionView; z: number; far: boolean; on: boolean; onClick: () => void }) {
  const { region, open, charted, pct, hidden, ready } = r
  const name = hidden ? 'Unknown signal' : region.name
  const size = region.size * z
  const status = charted ? 'charted' : open ? `${Math.round(pct * 100)} percent charted` : ready ? 'in range, ready to jump' : `locked, needs ${r.reqs.filter((q) => !q.done).map((q) => q.label.charAt(0).toLowerCase() + q.label.slice(1)).join(' and ')}`
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={`${name}, ${status}`} className="press flex min-h-11 min-w-11 flex-col items-center" style={{ width: Math.max(size, far ? 56 : 132) }}>
      <span className="relative block" style={{ width: size, height: size }}>
        {on && <span className="nv-pulse absolute -inset-2 rounded-full border-2 border-dashed" style={{ borderColor: ready ? '#8CF7D6' : '#fff' }} />}
        {ready && <span className="absolute inset-0 rounded-full" style={{ animation: 'cz-ring 2.4s ease-out infinite', border: '2px solid #8CF7D6' }} />}
        <span className="block" style={open || hidden ? undefined : { filter: ready ? 'saturate(.8)' : 'saturate(.35) brightness(.5)' }}><Place k={hidden ? 'unknown' : region.key} size={size} still={!open && !hidden} /></span>
      </span>
      {!far && <span className="mt-0.5 flex items-center gap-1 whitespace-nowrap rounded-full bg-black/60 px-2.5 py-0.5 text-[0.8125rem] font-bold">{charted ? <Check size={13} strokeWidth={3} className="text-gold" /> : !open && !ready ? <Lock size={11} className="text-ink2" /> : null}{name}</span>}
    </button>
  )
}

function Panel({ v, here, onLand }: { v: RegionView; here: boolean; onLand: () => void }) {
  const nav = useNavigate()
  const s = useGameStore()
  const { region, open, charted, hidden, ready, reqs, signals, pct } = v
  const boss = BOSS_TEMPLATES.find((b) => b.key === region.boss)
  const loot = ITEMS.filter((i) => i.unlock.kind === 'region' && i.unlock.key === region.key)
  const waiting = signals.filter((x) => x.state === 'open').length
  const short = coinsForRange(s, region.range) - coinBalance(s)
  const needsEngine = reqs.some((q) => q.kind === 'engine' && !q.done)
  return (
    <section aria-label={hidden ? 'Unknown signal' : region.name} aria-live="polite" className="facet absolute inset-x-3 bottom-3 z-20" style={{ ['--facet-line' as string]: charted ? 'var(--color-gold)' : ready ? '#8CF7D6' : region.hue }}>
      <div className="p-4 pl-5">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.125rem] font-bold leading-tight">{hidden ? 'Unknown signal' : region.name}</h2>
            <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink2">{hidden ? 'It is on no chart. Somebody should go and look.' : region.line}</p>
          </div>
          {(open || ready) && <Button data-tour="travel" className="shrink-0" onClick={onLand}>{ready ? 'Jump' : here ? 'Land' : 'Travel'}</Button>}
        </div>
        {open ? (
          <div className="mt-3 flex items-center gap-3 text-[0.8125rem]">
            <span className="min-w-0 flex-1"><AscentBar size="sm" value={pct} color={charted ? 'var(--color-gold)' : region.hue} label={`${region.name}, ${Math.round(pct * 100)} percent charted`} /></span>
            <span className="text-ink2">{charted ? 'Charted' : `${Math.round(pct * 100)}% charted`}{waiting > 0 && <>, <b className="text-gold">{waiting} {waiting === 1 ? 'signal' : 'signals'}</b></>}</span>
          </div>
        ) : (
          <>
            {!ready && (
              <ul className="mt-3 space-y-2">{reqs.map((q) => (
                <li key={q.kind} className="flex items-center gap-2.5 text-[0.8125rem]"><span className={`flex flex-1 items-center gap-1.5 ${q.done ? 'text-emerald' : 'font-semibold'}`}>{q.done ? <Check size={14} strokeWidth={3} /> : <Lock size={13} />}{q.label}</span><span className="w-20"><AscentBar size="sm" value={q.current / q.target} color={q.done ? 'var(--color-emerald)' : region.hue} label={`${q.label}, ${q.current} of ${q.target}`} /></span><span className="num w-10 text-right text-ink2">{q.current}/{q.target}</span></li>
              ))}</ul>
            )}
            <p className="mt-2.5 text-[0.8125rem] text-ink2">{hidden ? 'Whatever it is, it is worth finding.' : <>Waiting there: {signals.length} special missions{boss && `, ${boss.name}`}{loot.length > 0 && ` and ${loot.map((l) => l.name).join(', ')}`}.</>}</p>
            {!ready && (needsEngine && short <= 0
              ? <Button variant="secondary" full className="mt-3" onClick={() => nav('/hangar?s=engine')}>Upgrade the engine</Button>
              : <Button variant="secondary" full className="mt-3" onClick={() => nav(`/discover${hidden ? '' : `?c=${region.cats[0]}`}`)}>Find missions to get there</Button>)}
          </>
        )}
      </div>
    </section>
  )
}
