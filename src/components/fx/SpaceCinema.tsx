import { useEffect, useMemo, useState } from 'react'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { NOVA_STAGES } from '../../domain/cosmetics'
import { attackName, objectiveText, DIFFICULTY_BOSS } from '../../domain/bosses'
import { regionByKey, regionViews, REGIONS } from '../../domain/map'
import { MARK, SHIP_CLASSES, systemByKey } from '../../domain/ship'
import { COINS } from '../../domain/coins'
import { Button } from '../ui/primitives'
import { BossArt } from '../ui/BossArt'
import { Coin } from '../ui/PlayerParts'
import { MyShip, useShipLook } from '../ship/Ship'
import { flameOf } from '../ship/shipArt'
import { Place, Stars } from '../space/Place'
import { Hyperspace } from '../space/Hyperspace'
import { CountUp } from './CountUp'
import { MyNova } from './Nova'
import { Embers, GOLD, next, Shell, stop, useScene, type P } from './Cinema'

const an = (name: string, dur: number, delay: number, ease = 'cubic-bezier(.2,.8,.2,1)') => ({ animation: `${name} ${dur}s ${delay}s ${ease} both` })
const Bars = () => <>{['top-0 origin-top', 'bottom-0 origin-bottom'].map((c) => <span key={c} className={`absolute inset-x-0 h-[9%] bg-black ${c}`} style={{ animation: 'cz-bar-in .4s ease-out both' }} aria-hidden="true" />)}</>
const Foot = ({ children }: { children: React.ReactNode }) => <div className="absolute inset-x-6 bottom-[max(1.75rem,env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-[340px] flex-col items-center text-center" onClick={stop}>{children}</div>

/** Bay doors part, lamps run up, engines light, and the ship climbs out into the dark. */
export function LaunchCinema({ remaining, onDone }: P<'launch'>) {
  const name = useGameStore((s) => s.ship.name)
  const [f1, f2] = flameOf(useShipLook().engine)
  const ref = useScene([20, 380, 20, 380, 20, 380, 200], 4300)
  return (
    <Shell label={`${name} is launching`} onSkip={onDone} bg="#060814" pad={false}>
      <Stars fast />
      <div className="absolute inset-0" style={an('sx-bay', 1.5, 2.3, 'cubic-bezier(.6,0,.9,.5)')} aria-hidden="true">
        {[0, 1].map((i) => (
          <div key={i} className="absolute inset-y-0 w-1/2" style={{ [i ? 'right' : 'left']: 0, background: `linear-gradient(${i ? 270 : 90}deg, #0b1024, #1b2342 88%, #33407a)`, ...an(i ? 'sx-door-r' : 'sx-door-l', 1.5, 0.75, 'cubic-bezier(.6,0,.2,1)') }}>
            <span className="absolute inset-y-0 w-2" style={{ [i ? 'left' : 'right']: 0, background: 'repeating-linear-gradient(135deg,#F5C451 0 12px,#171a2c 12px 24px)' }} />
            {[18, 38, 58, 78].map((t) => <span key={t} className="absolute h-px w-full bg-white/10" style={{ top: `${t}%` }} />)}
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[42%]" style={an('sx-bay', 1.4, 2.4, 'ease-in')} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => [-1, 1].map((k) => <span key={`${i}${k}`} className="absolute h-3 w-3 rounded-full" style={{ left: `calc(50% + ${k * (70 + i * 22)}px)`, bottom: `${88 - i * 19}%`, background: '#F5C451', boxShadow: '0 0 14px #F5C451', ...an('sx-lamp', 0.5, 0.3 + (4 - i) * 0.22) }} />))}
      </div>
      <p className="num absolute inset-x-0 top-[17%] h-20 text-center text-[4rem] font-bold leading-none" aria-hidden="true">{[3, 2, 1].map((c, i) => <span key={c} className="absolute inset-x-0" style={{ opacity: 0, ...an('sx-count', 0.55, 0.4 + i * 0.55) }}>{c}</span>)}</p>
      <div className="absolute inset-x-0 bottom-[16%] flex justify-center" style={an('sx-climb', 3, 1.9, 'cubic-bezier(.7,0,.3,1)')}>
        <div className="relative" style={{ animation: 'cz-quake .28s 1.5s linear 5' }}>
          <span className="absolute left-1/2 top-[78%] h-[46vh] w-[74px] -translate-x-1/2 rounded-full" style={{ background: `linear-gradient(${f2}, ${f1}99 30%, transparent)`, transformOrigin: '50% 0', ...an('sx-plume', 2.4, 1.9, 'ease-out') }} aria-hidden="true" />
          <MyShip size={190} thrust="full" className="relative" />
        </div>
      </div>
      {[...Array(8)].map((_, i) => <span key={i} className="absolute bottom-[8%] left-1/2 h-24 w-24 rounded-full" style={{ opacity: 0, background: 'radial-gradient(circle, #c3cbea 0%, #8d98c655 45%, transparent 70%)', ['--sx' as string]: `${(i - 3.5) * 58}px`, ...an('sx-smoke', 1.9, 1.75 + (i % 3) * 0.12, 'ease-out') }} aria-hidden="true" />)}
      <Foot><h2 className="num text-[1.5rem] font-bold" style={an('cz-rise', 0.5, 3.7)}>{name} is flying</h2><p className="mt-1 text-ink2" style={an('cz-rise', 0.5, 3.9)}>Real missions are the fuel from here.</p><Button ref={ref} size="lg" full className="mt-5" style={an('cz-rise', 0.5, 4.2)} onClick={onDone}>{next(remaining)}</Button></Foot>
    </Shell>
  )
}

/** Departure, hyperspace, arrival. A mystery tears itself open instead of simply appearing. */
export function Voyage({ c, remaining, onDone }: P<'voyage'>) {
  const to = regionByKey.get(c.to) ?? REGIONS[0]
  const mystery = c.first && to.kind === 'mystery'
  const reduced = useReducedMotion()
  // a place you already know is a short hop; a first landing is an event
  const t0 = c.first ? 1.1 : 0.35, t1 = t0 + (c.first ? 2 : 0.9)
  const t2 = t1 + (mystery ? 1 : 0.2)
  const ref = useScene(c.first ? [20, 1000, 40, 60, 40, 60, 40, 1500, 180] : [20, 300, 60], (t2 + 1.5) * 1000)
  const speed = useMemo(() => (t: number) => (t < t0 ? 0.05 + (t / t0) ** 3 * 0.5 : t < t1 ? 1 : Math.max(0.02, 1 - (t - t1) * 3.2)), [t0, t1])
  const v = regionViews(useGameStore.getState()).find((x) => x.region.key === to.key)
  const open = v?.signals.filter((x) => x.state === 'open').length ?? 0
  return (
    <Shell label={`${c.first ? 'Discovered' : 'Arrived at'} ${to.name}`} onSkip={onDone} bg="#05070f" pad={false}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(60% 40% at 50% 40%, ${to.hue}40, transparent 75%)`, ...an('cz-pop', 1, t1) }} aria-hidden="true" />
      {!reduced && <Hyperspace at={speed} colors={['#FFFFFF', '#A9D8FF', to.hue]} />}
      <div className="absolute left-1/2 top-[76%]" style={{ opacity: 0, ...an('sx-leave', 1.3, 0.05, 'cubic-bezier(.6,0,1,.6)') }} aria-hidden="true"><div className="-translate-x-1/2"><Place k={c.from} size={330} still /></div></div>
      {!reduced && <span className="absolute inset-0 bg-white" style={{ opacity: 0, ...an('cz-flash', 0.6, t1 - 0.1, 'ease-out') }} aria-hidden="true" />}
      {mystery && !reduced && <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 36%, #fff, ${to.hue} 34%, #1B1240 72%)`, ...an('sx-rift', 1.6, t1, 'cubic-bezier(.5,0,.2,1)') }} aria-hidden="true" />}
      <div className="absolute inset-x-0 top-[13%] flex justify-center" style={an(mystery ? 'cz-bloom' : 'sx-arrive', mystery ? 1.3 : 1.2, t2, 'cubic-bezier(.1,.8,.2,1)')}><Place k={to.key} size="min(74vw, 300px)" /></div>
      <div className="absolute inset-x-0 top-[56%] flex justify-center" style={an('sx-glide', t1 + 0.9, 0, 'ease-in-out')}><div style={reduced ? undefined : { animation: `cz-quake .3s ${t0}s linear ${Math.round((t1 - t0) / 0.3)}` }}><MyShip size={112} thrust="full" /></div></div>
      {c.first && <Embers n={14} color={to.hue} />}
      <Foot>
        {mystery && <p className="text-[0.875rem] font-semibold" style={{ color: to.hue, ...an('cz-rise', 0.4, t2 + 0.3) }}>Unknown signal identified</p>}
        <h2 className="num text-[1.875rem] font-bold leading-tight" style={an('cz-slam', 0.5, t2 + 0.5, 'cubic-bezier(.2,1.4,.3,1)')}>{to.name}</h2>
        <p className="mt-1 text-ink2" style={an('cz-rise', 0.5, t2 + 0.8)}>{to.line}</p>
        {c.first && open > 0 && <p className="mt-2 text-[0.875rem] font-semibold text-gold" style={an('cz-rise', 0.5, t2 + 1)}>{open} special {open === 1 ? 'mission' : 'missions'} and a boss found</p>}
        <Button ref={ref} size="lg" full className="mt-5" style={an('cz-rise', 0.5, t2 + 1.2)} onClick={onDone}>{remaining > 1 ? 'Next' : c.first ? 'Land' : 'Continue'}</Button>
      </Foot>
    </Shell>
  )
}

/** where each system sits on the ship, in percent, so the arms weld the right place */
const SPOT = { engine: [50, 76], wings: [50, 52], shield: [50, 46], cockpit: [50, 40] } as const
/** Arms swing in, sparks fly, the new hardware lights up, and the screen says what it changes. */
export function RefitCinema({ c, remaining, onDone }: P<'refit'>) {
  const def = systemByKey[c.system]
  const key = `${c.system}Mk` as 'engineMk'
  const ref = useScene([15, 200, 15, 200, 15, 500, 140], 4300)
  const g = useGameStore.getState()
  const reached = c.system === 'engine' ? regionViews(g).filter((v) => !v.open && v.region.range === c.mark) : []
  const known = reached.filter((v) => !v.hidden).map((v) => v.region.name), hidden = reached.length - known.length
  const list = [...known, ...(hidden ? [hidden === 1 ? 'an unknown signal' : `${hidden} unknown signals`] : [])]
  const opens = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]
  const [x, y] = SPOT[c.system]
  return (
    <Shell label={`${def.name} upgraded to Mark ${MARK[c.mark]}`} onSkip={onDone} bg="radial-gradient(90% 60% at 50% 38%, #26316a 0%, #0a0e20 72%)">
      <Bars />
      <div className="absolute inset-x-0 top-0 h-full opacity-30" style={{ background: 'repeating-linear-gradient(90deg, transparent 0 46px, #6b7bd0 46px 47px), repeating-linear-gradient(0deg, transparent 0 46px, #6b7bd0 46px 47px)', maskImage: 'radial-gradient(60% 40% at 50% 38%, #000, transparent)', WebkitMaskImage: 'radial-gradient(60% 40% at 50% 38%, #000, transparent)' }} aria-hidden="true" />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <div className="relative mb-9 h-[290px] w-[232px]">
          <div className="absolute inset-0" style={{ ...an('cz-whiten', 1, 1.9, 'ease-in') }}><MyShip size={232} thrust="off" over={{ [key]: c.mark - 1 }} /></div>
          <div className="absolute inset-0" style={an('cz-bloom', 1, 2.8, 'cubic-bezier(.2,1,.3,1)')}><MyShip size={232} thrust="full" shieldOn={c.system === 'shield'} over={{ [key]: c.mark }} /></div>
          <div className="absolute" style={{ left: `${x}%`, top: `${y}%`, opacity: 0, ...an('sx-weld', 2.3, 0.4, 'linear') }} aria-hidden="true">
            {[-1, 1].map((k) => (
              <div key={k} style={{ animation: `sx-arm-${k < 0 ? 'l' : 'r'} 2.2s .3s cubic-bezier(.3,.9,.3,1) both` }} className="absolute">
                <svg width="150" height="60" viewBox="0 0 150 60" style={{ position: 'absolute', top: -30, [k < 0 ? 'right' : 'left']: 34, transform: k < 0 ? undefined : 'scaleX(-1)' }}><path d="M0 12 L70 12 L118 30" stroke="#8fa0dc" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d="M0 12 L70 12 L118 30" stroke="#2c3768" strokeWidth="4" strokeLinejoin="round" fill="none" /><circle cx="70" cy="12" r="9" fill="#F5C451" /><path d="M116 22 L144 30 L116 38 Z" fill="#dfe6ff" /></svg>
              </div>
            ))}
            {[...Array(14)].map((_, i) => <span key={i} className="absolute h-1 w-1 rounded-full bg-[#FFE28A]" style={{ ['--sx' as string]: `${Math.cos(i * 1.9) * (30 + (i % 4) * 14)}px`, ['--sy' as string]: `${Math.sin(i * 1.9) * 30 + 34}px`, animation: `sx-spark .5s ${0.8 + (i % 5) * 0.12}s ease-out 3 both` }} />)}
          </div>
        </div>
        <h2 className="num mt-2 text-[1.625rem] font-bold leading-tight" style={{ color: GOLD, ...an('cz-slam', 0.5, 3.2, 'cubic-bezier(.2,1.4,.3,1)') }}>{def.name} Mark {MARK[c.mark]}</h2>
        <p className="num mt-2 text-[1rem] font-semibold" style={an('cz-rise', 0.5, 3.6)}><span className="text-ink3">{def.effect(def.value[c.mark - 2])}</span> → <span className="text-emerald">{def.effect(def.value[c.mark - 1])}</span></p>
        {opens && <p className="mt-2 text-ink2" style={an('cz-rise', 0.5, 3.85)}>Now within jump range: {opens}.</p>}
        <Button ref={ref} size="lg" full className="mt-5" style={an('cz-rise', 0.5, 4.1)} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** The hull itself grows up: the old ship folds into light and the next class flies out of it. */
export function ShipEvolution({ c, remaining, onDone }: P<'ship'>) {
  const now = SHIP_CLASSES[c.to - 1], name = useGameStore((s) => s.ship.name)
  const ref = useScene([30, 200, 30, 200, 30, 900, 60, 60, 200], 4900)
  return (
    <Shell label={`${name} is now ${now.name} class`} onSkip={onDone} bg="#060814">
      <Stars hue="#F5C451" hue2="#6F4FF5" fast />
      <Bars />
      {[0, 1, 2].map((i) => <span key={i} className="absolute left-1/2 top-[38%] -ml-[90px] -mt-[90px] h-[180px] w-[180px] rounded-full border-2" style={{ borderColor: i % 2 ? '#8CF7D6' : GOLD, opacity: 0, ...an('sx-implode', 1.5, 0.5 + i * 0.35, 'cubic-bezier(.5,0,.9,.4)') }} aria-hidden="true" />)}
      <span className="absolute left-1/2 top-[38%] -ml-[100px] -mt-[100px] h-[200px] w-[200px] rounded-full border-2" style={{ borderColor: '#fff', opacity: 0, ...an('cz-ring', 1.3, 2.75, 'ease-out') }} aria-hidden="true" />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <div className="relative mb-9 h-[275px] w-[220px]">
          <div className="absolute inset-0" style={an('cz-whiten', 1.6, 1.1, 'ease-in')}><MyShip size={220} thrust="full" over={{ cls: c.from }} /></div>
          <div className="absolute inset-0" style={an('cz-bloom', 1.2, 2.7, 'cubic-bezier(.2,1,.3,1)')}><MyShip size={220} thrust="full" shieldOn over={{ cls: c.to }} /></div>
        </div>
        <h2 className="num mt-3 text-[2rem] font-bold leading-none" style={{ color: GOLD, ...an('cz-slam', 0.5, 3.6, 'cubic-bezier(.2,1.4,.3,1)') }}>{now.name} class</h2>
        <p className="mt-2 text-ink2" style={an('cz-rise', 0.5, 4.1)}>{now.line}</p>
        <Button ref={ref} size="lg" full className="mt-6" style={an('cz-rise', 0.5, 4.6)} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

const BARE = { head: '', neck: '', back: '', face: '' }
/** Nova curls up, the stars around them fall inward, and someone new uncurls. */
export function EvolveCinema({ c, remaining, onDone }: P<'evolve'>) {
  const [done, setDone] = useState(false)
  useEffect(() => { const t = setTimeout(() => setDone(true), 2300); return () => clearTimeout(t) }, [])
  const ref = useScene([20, 80, 20, 80, 20, 900, 160], 4500)
  const name = NOVA_STAGES.find((s) => s.stage === c.to)?.name ?? 'Nova'
  return (
    <Shell label={`Nova evolved into ${name}`} onSkip={onDone} bg="#060814">
      <Stars hue="#6F4FF5" hue2="#19D9A2" fast />
      {[...Array(18)].map((_, i) => <span key={i} className="absolute left-1/2 top-[40%] h-1.5 w-1.5 rounded-full" style={{ background: i % 3 ? '#A996FF' : '#8CF7D6', opacity: 0, ['--sx' as string]: `${Math.cos(i * 2.4) * 220}px`, ['--sy' as string]: `${Math.sin(i * 2.4) * 260}px`, ...an('sx-gather', 1.3, 0.3 + (i % 6) * 0.14, 'cubic-bezier(.6,0,.9,.6)') }} aria-hidden="true" />)}
      <div className="pointer-events-none absolute left-1/2 top-0 h-full w-[200px] -translate-x-1/2" aria-hidden="true"><div className="h-full w-full" style={{ background: 'linear-gradient(90deg,transparent,rgba(233,228,255,.85),transparent)', ...an('cz-pillar', 1.7, 1.7, 'ease-in-out') }} /></div>
      <Embers n={20} color="#A996FF" />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <p className="h-5 text-[0.875rem] text-ink2">{!done && 'Something is happening to Nova…'}</p>
        <div className="relative my-4 h-[190px] w-[190px]">
          <div className="absolute inset-0" style={an('cz-whiten', 1.6, 0.9, 'ease-in')}><MyNova size={190} mood="surprised" over={{ ...BARE, stage: c.from }} /></div>
          <div className="absolute inset-0" style={an('cz-bloom', 1.2, 2.5, 'cubic-bezier(.2,1,.3,1)')}><MyNova size={190} mood="celebrate" over={{ ...BARE, stage: c.to }} /></div>
        </div>
        <h2 className="num text-[2rem] font-bold" style={an('cz-slam', 0.5, 3.4, 'cubic-bezier(.2,1.4,.3,1)')}>{name}</h2>
        <p className="mt-1 text-ink2" style={an('cz-rise', 0.5, 3.9)}>Nova has evolved with you</p>
        <Button ref={ref} size="lg" full className="mt-6" style={an('cz-rise', 0.5, 4.3)} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** Red alert, a shape in the dark, shields up, a name. */
export function BossIntro({ c, remaining, onDone }: P<'intro'>) {
  const b = c.boss
  const skill = useGameStore((s) => (b.objective.type === 'completions' && b.objective.skillId ? s.skills[b.objective.skillId]?.name : undefined))
  const home = REGIONS.find((r) => r.boss === b.template)?.key
  const ref = useScene([80, 200, 80, 200, 80, 700, 180], 4300)
  return (
    <Shell label={`${b.name} appears`} onSkip={onDone} bg="#05070f" pad={false}>
      <Stars hue={b.color} hue2={b.color} />
      {home && <div className="absolute -right-24 top-[6%] opacity-60" style={{ filter: 'brightness(.55)' }} aria-hidden="true"><Place k={home} size={260} still /></div>}
      <Bars />
      <span className="absolute inset-0" style={{ boxShadow: 'inset 0 0 120px 30px #FF3B4E', opacity: 0, animation: 'sx-alert .7s .1s ease-in-out 3 both' }} aria-hidden="true" />
      <p className="num absolute inset-x-0 top-[14%] text-center text-[1.0625rem] font-bold tracking-[0.1em] text-[#FF9AA5]" style={{ opacity: 0, ...an('sx-warn', 2.1, 0.1, 'linear') }} aria-hidden="true">Contact ahead</p>
      <div className="absolute inset-x-0 top-[15%] flex justify-center" style={{ animation: 'cz-quake .5s 2.3s linear both' }}>
        <div className="relative" style={an('cz-loom', 2, 0.7)}>
          <BossArt art={b.art} color={b.color} size={250} phase={(b.difficulty ?? 'normal') === 'legend' ? 2 : 1} />
          <span className="absolute -inset-2 rounded-full border-[3px]" style={{ borderColor: b.color, background: `radial-gradient(circle, transparent 62%, ${b.color}40)`, ...an('cz-pop', 0.6, 2.4) }} aria-hidden="true" />
        </div>
      </div>
      <div className="absolute inset-x-0 top-[53%] flex justify-center" style={an('sx-enter', 1.6, 0.2)}><MyShip size={78} thrust="full" shieldOn /></div>
      <Foot>
        <h2 className="num text-[1.875rem] font-bold uppercase leading-none" style={{ color: b.color, ...an('cz-slam', 0.5, 2.6, 'cubic-bezier(.2,1.4,.3,1)') }}>{b.name}</h2>
        <p className="mt-3 max-w-[30ch] text-ink" style={an('cz-rise', 0.5, 3.1)}>{objectiveText(b.objective, skill)} to break through.</p>
        <p className="mt-1.5 text-[0.8125rem] text-ink2" style={an('cz-rise', 0.5, 3.4)}>{b.difficulty ? `${DIFFICULTY_BOSS[b.difficulty].label}. ` : ''}Watch for {attackName(b)}.</p>
        <Button ref={ref} size="lg" full className="mt-5" style={an('cz-rise', 0.5, 4)} onClick={onDone}>{remaining > 1 ? 'Next' : 'Begin the expedition'}</Button>
      </Foot>
    </Shell>
  )
}

const SHARDS = ['polygon(0 0, 60% 0, 40% 55%, 0 45%)', 'polygon(60% 0, 100% 0, 100% 40%, 40% 55%)', 'polygon(0 45%, 40% 55%, 55% 100%, 0 100%)', 'polygon(40% 55%, 100% 40%, 100% 100%, 55% 100%)']
const FLING = [[-120, -80, -34], [110, -92, 30], [-96, 84, -26], [124, 70, 38]]
/** Attack run, full beam, the shield goes, the boss goes, and Nova comes out to count the salvage. */
export function BossVictory({ c, remaining, onDone }: P<'boss'>) {
  const b = c.boss
  const [f1, f2] = flameOf(useShipLook().engine)
  const ref = useScene([20, 900, 60, 60, 60, 500, 220], 4700)
  return (
    <Shell label={`Victory. ${b.name} defeated`} onSkip={onDone} bg="#05070f" pad={false}>
      <Stars hue={b.color} hue2="#F5C451" fast />
      <Embers n={18} color={b.color} />
      <div className="absolute left-1/2 top-[11%] h-[210px] w-[210px] -translate-x-1/2">
        <div className="absolute inset-0" style={{ animation: 'cz-shake .5s 1.4s ease-out 2 both' }}>
          <div className="absolute inset-0" style={an('cz-vanish', 0.01, 2.35)}><BossArt art={b.art} color={b.color} size={210} phase={2} /></div>
          <span className="absolute -inset-3 rounded-full border-[3px]" style={{ borderColor: b.color, background: `radial-gradient(circle, transparent 60%, ${b.color}55)`, ...an('sx-shield-pop', 0.5, 1.5, 'ease-out') }} aria-hidden="true" />
          {SHARDS.map((clip, i) => <div key={i} className="absolute inset-0 opacity-0" style={{ clipPath: clip, ['--sx' as string]: `${FLING[i][0]}px`, ['--sy' as string]: `${FLING[i][1]}px`, ['--sr' as string]: `${FLING[i][2]}deg`, ...an('cz-shard', 1.4, 2.35, 'cubic-bezier(.2,.7,.3,1)') }}><BossArt art={b.art} color={b.color} size={210} /></div>)}
        </div>
        {[0, 0.18].map((d) => <span key={d} className="absolute inset-0 rounded-full border-[3px]" style={{ borderColor: d ? b.color : '#fff', opacity: 0, ...an('cz-ring', 1.2, 2.4 + d, 'ease-out') }} aria-hidden="true" />)}
        <div className="absolute inset-0 flex items-center justify-center" style={an('cz-pop', 0.6, 3.1, 'cubic-bezier(.2,1.3,.3,1)')}><MyNova size={158} mood="celebrate" /></div>
      </div>
      <span className="absolute left-1/2 top-[24%] h-[32%] w-[26px] -translate-x-1/2 rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${f1}, #fff, ${f2}, transparent)`, transformOrigin: '50% 100%', opacity: 0, ...an('sx-beam', 1.3, 1.15, 'ease-out') }} aria-hidden="true" />
      <div className="absolute inset-x-0 top-[52%] flex justify-center" style={an('sx-strafe', 4.2, 0, 'cubic-bezier(.4,0,.3,1)')}><MyShip size={104} thrust="full" shieldOn /></div>
      <div className="pointer-events-none absolute inset-0 bg-white" aria-hidden="true" style={{ opacity: 0, ...an('cz-flash', 0.6, 2.3, 'ease-out') }} />
      <Foot>
        <h2 className="num text-[2.375rem] font-bold leading-none tracking-[0.12em]" style={{ color: GOLD, ...an('cz-slam', 0.5, 2.9, 'cubic-bezier(.2,1.4,.3,1)') }}>VICTORY</h2>
        <p className="mt-2 text-ink2" style={an('cz-rise', 0.5, 3.4)}>{b.name} has fallen</p>
        <div className="num mt-3 flex items-center gap-5 text-[1.375rem] font-bold" style={an('cz-rise', 0.5, 3.8)}>
          <span className="text-emerald">+<CountUp value={b.xpReward} duration={900} /> XP</span>
          <span className="inline-flex items-center gap-1.5 text-gold"><Coin size={22} />+{Math.round(b.xpReward / COINS.bossShare)}</span>
        </div>
        <Button ref={ref} size="lg" full className="mt-5" style={an('cz-rise', 0.5, 4.4)} onClick={onDone}>{next(remaining)}</Button>
      </Foot>
    </Shell>
  )
}
