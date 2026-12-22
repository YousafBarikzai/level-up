import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useUiStore, type Celebration } from '../../store/useUiStore'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { rankForLevel } from '../../domain/levels'
import { NOVA_LINES, NOVA_STAGES } from '../../domain/cosmetics'
import { attackName, objectiveText, DIFFICULTY_BOSS } from '../../domain/bosses'
import { itemById, RARITY_COLOR, SLOT_LABEL } from '../../domain/items'
import { REGIONS } from '../../domain/map'
import { COINS } from '../../domain/coins'
import { haptic } from '../../hooks/useFeedback'
import { Button, SkillTile } from '../ui/primitives'
import { BossArt } from '../ui/BossArt'
import { Icon } from '../ui/Icon'
import { ItemPreview } from '../ui/ItemPreview'
import { Coin, usePlayerLook } from '../ui/PlayerParts'
import { Scene } from '../art/Scene'
import { CountUp } from './CountUp'
import { MyNova } from './Nova'

const GOLD = '#F5C451'
const SHARDS = [
  'polygon(0 0, 60% 0, 40% 55%, 0 45%)',
  'polygon(60% 0, 100% 0, 100% 40%, 40% 55%)',
  'polygon(0 45%, 40% 55%, 55% 100%, 0 100%)',
  'polygon(40% 55%, 100% 40%, 100% 100%, 55% 100%)',
]
const FLING = [[-70, -50, -24], [64, -58, 20], [-56, 52, -16], [72, 44, 28]]
type P<T extends Celebration['type']> = { c: Extract<Celebration, { type: T }>; remaining: number; onDone: () => void }

/** Focus the main button once the scene has settled, so Enter always works. */
function useScene(pattern: number[], focusAfter: number) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    haptic(pattern)
    const t = setTimeout(() => ref.current?.focus({ preventScroll: true }), focusAfter)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return ref
}

/** Dismisses with tap anywhere, Esc, or the Skip button. Never blocks input for longer than one tap. */
function useSkip(onSkip: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onSkip() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onSkip])
}

function Embers({ n = 26, color = GOLD }: { n?: number; color?: string }) {
  const parts = useMemo(() => Array.from({ length: n }, (_, i) => ({
    left: 6 + Math.random() * 88, size: 2 + Math.random() * 4, delay: 0.2 + Math.random() * 2.4, dur: 2.2 + Math.random() * 1.8,
    dx: (Math.random() - 0.5) * 50, c: i % 5 === 0 ? '#FFE08A' : i % 7 === 0 ? '#A996FF' : color,
  })), [n, color])
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {parts.map((p, i) => (
        <span key={i} className="absolute bottom-[-10px] rounded-full" style={{
          left: `${p.left}%`, width: p.size, height: p.size, background: p.c,
          animation: `cz-ember ${p.dur}s ${p.delay}s ease-out both`, ['--dx' as string]: `${p.dx}px`,
        }} />
      ))}
    </div>
  )
}

/** The celebration effect the player has equipped. */
export function CelebrateFx({ kind }: { kind: string }) {
  const parts = useMemo(() => Array.from({ length: 22 }, () => ({ l: Math.random() * 100, d: Math.random() * 2.2, t: 3 + Math.random() * 2.4, dx: (Math.random() - 0.5) * 160, r: 180 + Math.random() * 500, s: 0.7 + Math.random() * 0.8 })), [])
  if (kind === 'petals') return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {parts.map((p, i) => <svg key={i} viewBox="0 0 20 20" width={18 * p.s} height={18 * p.s} className="absolute top-0" style={{ left: `${p.l}%`, animation: `cz-petal ${p.t}s ${p.d}s ease-in both`, ['--dx' as string]: `${p.dx}px`, ['--rot' as string]: `${p.r}deg` }}><path d="M10 1 Q19 8 10 19 Q1 8 10 1 Z" fill={i % 3 ? '#FF9CC2' : '#FFD0DE'} /></svg>)}
    </div>)
  if (kind === 'meteors') return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {parts.slice(0, 13).map((p, i) => <span key={i} className="absolute h-[2.5px] w-[110px] rounded-full" style={{ left: `${30 + p.l}%`, top: `${(i * 7) % 46}%`, background: 'linear-gradient(90deg,#fff,rgba(169,150,255,.7) 30%,transparent)', animation: `cz-meteor ${0.9 + p.s * 0.7}s ${p.d * 1.4}s ease-in both` }} />)}
    </div>)
  if (kind === 'lanterns') return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {parts.slice(0, 15).map((p, i) => <svg key={i} viewBox="0 0 24 32" width={24 * p.s} height={32 * p.s} className="absolute bottom-0" style={{ left: `${p.l}%`, animation: `cz-lantern ${p.t + 1.6}s ${p.d * 0.7}s ease-out both`, ['--dx' as string]: `${p.dx / 3}px` }}><ellipse cx="12" cy="16" rx="12" ry="16" fill="#FFB35C" opacity=".2" /><path d="M5 5 H19 L21 20 Q12 26 3 20 Z" fill="#FF9A4C" /><path d="M9 12 Q12 7 15 12 L14 20 H10 Z" fill="#FFF0B8" /></svg>)}
    </div>)
  return <div className="cz-rays pointer-events-none absolute left-1/2 top-[38%] h-[170vmax] w-[170vmax]" aria-hidden="true" />
}

function Shell({ label, onSkip, children, bg = 'radial-gradient(120% 80% at 50% 38%, #1a1530 0%, #070a15 70%), #070a15', scene }: {
  label: string; onSkip: () => void; children: React.ReactNode; bg?: string; scene?: string
}) {
  useSkip(onSkip)
  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label={label}
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden px-6"
      style={{ background: bg }} onClick={onSkip}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
    >
      {scene && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] opacity-45" style={{ maskImage: 'linear-gradient(transparent, #000 65%)', WebkitMaskImage: 'linear-gradient(transparent, #000 65%)' }}><Scene name={scene} /></div>}
      <button
        type="button" onClick={(e) => { e.stopPropagation(); onSkip() }}
        className="press absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 h-11 rounded-full px-4 text-[0.8125rem] font-semibold text-ink2"
      >
        Skip
      </button>
      {children}
    </motion.div>
  )
}
const next = (remaining: number) => (remaining > 1 ? 'Next' : 'Continue')
const stop = (e: React.MouseEvent) => e.stopPropagation()

function LevelCinema({ c, remaining, onDone }: P<'level'>) {
  const me = usePlayerLook()
  const oldRank = rankForLevel(c.from), newRank = rankForLevel(c.to)
  const rankUp = oldRank !== newRank
  const ref = useScene([30, 60, 40, 80, 120], 3900)
  return (
    <Shell label={`Level up. You reached level ${c.to}`} onSkip={onDone} scene={me.bg}>
      <CelebrateFx kind={me.celebrate} />
      <Embers n={18} />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <div className="relative flex h-[190px] w-[190px] items-center justify-center">
          <span className="absolute h-[150px] w-[150px] rounded-full border-2" style={{ borderColor: GOLD, animation: 'cz-ring 1.1s 1.35s ease-out both' }} />
          <span className="absolute h-[150px] w-[150px] rounded-full border" style={{ borderColor: '#FFE08A', animation: 'cz-ring 1.3s 1.6s ease-out both' }} />
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <polygon points="50,5 91,27.5 91,72.5 50,95 9,72.5 9,27.5" fill="#140f22" stroke={GOLD} strokeWidth="2.6" strokeLinejoin="round"
              pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'draw 1.1s 0.35s cubic-bezier(.3,.7,.2,1) forwards' }} />
            <polygon points="50,15 82,33 82,67 50,85 18,67 18,33" fill="none" stroke="rgba(245,196,81,0.35)" strokeWidth="1"
              pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'draw 1.2s 0.7s ease-out forwards' }} />
          </svg>
          <div className="num relative h-[64px] w-[100px] overflow-hidden text-[3.5rem] font-bold leading-[64px]" style={{ color: GOLD }} aria-hidden="true">
            <span className="absolute inset-0" style={{ animation: 'cz-roll-out 0.5s 1.35s ease-in both' }}>{c.from}</span>
            <span className="absolute inset-0" style={{ animation: 'cz-roll-in 0.6s 1.5s cubic-bezier(.2,1.2,.3,1) both', opacity: 0 }}>{c.to}</span>
          </div>
        </div>
        <p className="micro mt-1" style={{ color: GOLD, animation: 'cz-track 1s 1.8s cubic-bezier(.2,.8,.2,1) both' }}>Level up</p>
        <h2 className="num mt-1 text-[1.875rem] font-bold leading-tight" style={{ animation: 'cz-rise .6s 1.95s both' }}>Level {c.to}</h2>
        <div className="relative mt-2 h-7 w-full" style={{ animation: 'cz-rise .5s 2.4s both' }}>
          <span className="absolute inset-0 text-ink3" style={rankUp ? { animation: 'cz-fade-out .5s 2.9s forwards' } : { display: 'none' }}>{oldRank}</span>
          <span className="absolute inset-0 font-semibold" style={{ color: GOLD, ...(rankUp ? { animation: 'cz-pop .6s 3.1s cubic-bezier(.2,1.3,.3,1) both' } : {}) }}>
            {rankUp ? <>New rank · {newRank}</> : newRank}
          </span>
        </div>
        <div className="mt-2" style={{ animation: 'cz-nova-in .9s 2.9s cubic-bezier(.2,.9,.3,1) both' }}><MyNova size={96} mood="celebrate" /></div>
        <Button ref={ref} size="lg" full className="mt-5" style={{ animation: 'cz-rise .5s 3.7s both' }} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** Nova dissolves into light and returns as the next stage. */
/** accessories come off for an evolution, so the change of shape is what you see */
const BARE = { head: '', neck: '', back: '', face: '' }
function EvolveCinema({ c, remaining, onDone }: P<'evolve'>) {
  const [done, setDone] = useState(false)
  useEffect(() => { const t = setTimeout(() => setDone(true), 1500); return () => clearTimeout(t) }, [])
  const ref = useScene([20, 80, 20, 80, 160], 3200)
  const name = NOVA_STAGES.find((s) => s.stage === c.to)?.name ?? 'Nova'
  return (
    <Shell label={`Nova evolved into ${name}`} onSkip={onDone} bg="radial-gradient(90% 60% at 50% 42%, #2a1f66 0%, #070a15 72%), #070a15">
      <div className="pointer-events-none absolute left-1/2 top-0 h-full w-[180px] -translate-x-1/2" aria-hidden="true"><div className="h-full w-full" style={{ background: 'linear-gradient(90deg,transparent,rgba(233,228,255,.85),transparent)', animation: 'cz-pillar 1.5s 1s ease-in-out both' }} /></div>
      <Embers n={24} color="#A996FF" />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <p className="micro h-4">{!done && 'Something is happening'}</p>
        <div className="relative my-4 h-[190px] w-[190px]">
          <div className="absolute inset-0" style={{ animation: 'cz-whiten 1.4s .5s ease-in both' }}><MyNova size={190} mood="surprised" over={{ ...BARE, stage: c.from }} /></div>
          <div className="absolute inset-0" style={{ animation: 'cz-bloom 1s 1.8s cubic-bezier(.2,1,.3,1) both' }}><MyNova size={190} mood="celebrate" over={{ ...BARE, stage: c.to }} /></div>
        </div>
        <h2 className="num text-[1.875rem] font-bold" style={{ animation: 'cz-slam .5s 2.4s cubic-bezier(.2,1.4,.3,1) both' }}>{name}</h2>
        <p className="mt-1 text-ink2" style={{ animation: 'cz-rise .5s 2.8s both' }}>Nova has evolved with you</p>
        <Button ref={ref} size="lg" full className="mt-6" style={{ animation: 'cz-rise .5s 3.1s both' }} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** Letterboxed entrance: silhouette, flash, name. */
function BossIntro({ c, remaining, onDone }: P<'intro'>) {
  const b = c.boss
  const skill = useGameStore((s) => (b.objective.type === 'completions' && b.objective.skillId ? s.skills[b.objective.skillId]?.name : undefined))
  const ref = useScene([60, 120, 160], 2400)
  return (
    <Shell label={`${b.name} appears`} onSkip={onDone} bg={`radial-gradient(90% 60% at 50% 46%, ${b.color}40 0%, transparent 70%), #05070f`}>
      <span className="absolute inset-x-0 top-0 h-[11%] origin-top bg-black" style={{ animation: 'cz-bar-in .4s ease-out both' }} aria-hidden="true" />
      <span className="absolute inset-x-0 bottom-0 h-[11%] origin-bottom bg-black" style={{ animation: 'cz-bar-in .4s ease-out both' }} aria-hidden="true" />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <div style={{ animation: 'cz-quake .5s 1.2s linear both' }}><div style={{ animation: 'cz-loom 1.5s .3s cubic-bezier(.2,.8,.2,1) both' }}><BossArt art={b.art} color={b.color} size={210} phase={(b.difficulty ?? 'normal') === 'legend' ? 2 : 1} /></div></div>
        <h2 className="num mt-4 text-[1.875rem] font-bold uppercase leading-none" style={{ color: b.color, animation: 'cz-slam .5s 1.35s cubic-bezier(.2,1.4,.3,1) both' }}>{b.name}</h2>
        <p className="mt-3 max-w-[30ch] text-ink2" style={{ animation: 'cz-rise .5s 1.8s both' }}>{objectiveText(b.objective, skill)} to bring it down.</p>
        <p className="mt-2 text-[0.8125rem] text-ink3" style={{ animation: 'cz-rise .5s 2s both' }}>{b.difficulty ? `${DIFFICULTY_BOSS[b.difficulty].label} · ` : ''}Attack: {attackName(b)}</p>
        <Button ref={ref} size="lg" full className="mt-6" style={{ animation: 'cz-rise .5s 2.2s both' }} onClick={onDone}>{remaining > 1 ? 'Next' : 'Begin the fight'}</Button>
      </div>
    </Shell>
  )
}

/** Three beats: Nova lands the final blow, the boss shatters, the spoils are counted. */
function BossVictory({ c, remaining, onDone }: P<'boss'>) {
  const b = c.boss
  const ref = useScene([20, 300, 60, 40, 160], 3300)
  return (
    <Shell label={`Victory. ${b.name} defeated`} onSkip={onDone} bg={`radial-gradient(110% 80% at 50% 36%, ${b.color}33 0%, transparent 68%), #070a15`}>
      <div className="pointer-events-none absolute inset-0 bg-white" aria-hidden="true" style={{ opacity: 0, animation: 'cz-flash .5s 1.15s ease-out both' }} />
      <Embers n={20} color={b.color} />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <div className="relative h-[180px] w-[180px]" style={{ animation: 'cz-shake .6s .7s ease-out both' }}>
          <div className="absolute inset-0" style={{ animation: 'cz-vanish .01s 1.2s forwards' }}><BossArt art={b.art} color={b.color} size={180} phase={2} /></div>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true" style={{ overflow: 'visible' }}>
            <path d="M-6 96 Q52 60 104 2" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'cz-slash .55s .62s ease-out both' }} />
            <path d="M-4 10 Q46 46 108 90" stroke={GOLD} strokeWidth="3" fill="none" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'cz-slash .55s .8s ease-out both' }} />
          </svg>
          {SHARDS.map((clip, i) => (
            <div key={i} className="absolute inset-0 opacity-0" style={{
              clipPath: clip, animation: 'cz-shard 1.1s 1.2s cubic-bezier(.2,.7,.3,1) both',
              ['--sx' as string]: `${FLING[i][0]}px`, ['--sy' as string]: `${FLING[i][1]}px`, ['--sr' as string]: `${FLING[i][2]}deg`,
            }}><BossArt art={b.art} color={b.color} size={180} /></div>
          ))}
          <div className="absolute bottom-0 left-0" style={{ opacity: 0, animation: 'cz-strike 1s .1s ease-in-out both' }}><MyNova size={84} mood="focused" /></div>
          <div className="absolute inset-0 flex items-center justify-center" style={{ animation: 'cz-pop .6s 2s cubic-bezier(.2,1.3,.3,1) both' }}><MyNova size={140} mood="celebrate" /></div>
        </div>
        <h2 className="num mt-3 text-[2.25rem] font-bold leading-none tracking-[0.12em]" style={{ color: GOLD, animation: 'cz-slam .5s 1.6s cubic-bezier(.2,1.4,.3,1) both' }}>VICTORY</h2>
        <p className="mt-2 text-ink2" style={{ animation: 'cz-rise .5s 2s both' }}>{b.name} has fallen</p>
        <div className="num mt-4 flex items-center gap-5 text-[1.375rem] font-bold" style={{ animation: 'cz-rise .5s 2.5s both' }}>
          <span className="text-emerald">+<CountUp value={b.xpReward} duration={900} /> XP</span>
          <span className="inline-flex items-center gap-1.5 text-gold"><Coin size={22} />+{Math.round(b.xpReward / COINS.bossShare)}</span>
        </div>
        <Button ref={ref} size="lg" full className="mt-6" style={{ animation: 'cz-rise .5s 3.1s both' }} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** Every step of the campaign lights up in order, then the seal lands. */
function CampaignFinale({ c, remaining, onDone }: P<'campaign'>) {
  const k = c.campaign
  const ref = useScene([20, 40, 20, 40, 20, 40, 120], 2800)
  const n = k.steps.length
  const pts = k.steps.map((_, i) => [20 + (i / Math.max(1, n - 1)) * 280, 60 + Math.sin(i * 1.25) * 22] as const)
  return (
    <Shell label={`Campaign complete: ${k.title}`} onSkip={onDone} bg={`radial-gradient(100% 70% at 50% 40%, ${k.color}33 0%, transparent 70%), #070a15`}>
      <Embers n={22} color={k.color} />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <svg viewBox="0 0 320 120" className="w-full" aria-hidden="true" style={{ overflow: 'visible' }}>
          <path d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')} stroke="rgba(255,255,255,.14)" strokeWidth="3" fill="none" />
          <path d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')} stroke={k.color} strokeWidth="4" fill="none" strokeLinejoin="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'draw 1.5s .2s ease-in-out forwards' }} />
          {pts.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="10" fill="#0A0D18" stroke={k.color} strokeWidth="2.5" /><circle r="6" fill={GOLD} style={{ animation: `cz-pop .35s ${0.2 + (i / n) * 1.5}s both` }} /></g>)}
        </svg>
        <span className="mt-2 flex h-20 w-20 items-center justify-center" style={{ color: k.color, animation: 'cz-stamp .5s 1.8s cubic-bezier(.2,1.3,.3,1) both' }}><Icon name={k.icon} size={60} strokeWidth={1.6} /></span>
        <p className="micro mt-3" style={{ color: GOLD, animation: 'cz-track .9s 2s both' }}>Campaign complete</p>
        <h2 className="mt-1 text-[1.5rem] font-bold leading-tight" style={{ animation: 'cz-rise .5s 2.1s both' }}>{k.title}</h2>
        <p className="num mt-3 inline-flex items-center gap-1.5 font-bold text-gold" style={{ animation: 'cz-rise .5s 2.4s both' }}><Coin size={20} />+{COINS.campaign}</p>
        <Button ref={ref} size="lg" full className="mt-6" style={{ animation: 'cz-rise .5s 2.7s both' }} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** The region fills with colour, then it is stamped onto the map. */
function RegionCharted({ c, remaining, onDone }: P<'region'>) {
  const r = REGIONS.find((x) => x.key === c.region)
  const ref = useScene([20, 100, 60], 2200)
  if (!r) return null
  return (
    <Shell label={`${r.name} charted`} onSkip={onDone} bg="#05070f">
      <div className="absolute inset-0" style={{ animation: 'cz-colour 1.6s .3s ease-out both' }}><Scene name={r.key} /></div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#05070f] via-[#05070f]/30 to-transparent" />
      <div className="absolute inset-x-6 bottom-[max(2rem,env(safe-area-inset-bottom))] mx-auto flex max-w-[340px] flex-col items-center text-center" onClick={stop}>
        <span className="num mb-5 rounded-[6px] border-[3px] px-4 py-1 text-[1.5rem] font-bold uppercase tracking-[0.14em]" style={{ borderColor: GOLD, color: GOLD, background: 'rgba(5,7,15,.55)', animation: 'cz-stamp .5s 1.3s cubic-bezier(.2,1.3,.3,1) both' }}>Charted</span>
        <h2 className="text-[1.75rem] font-bold leading-tight" style={{ animation: 'cz-rise .5s 1.6s both' }}>{r.name}</h2>
        <p className="mt-1 text-ink" style={{ animation: 'cz-rise .5s 1.8s both' }}>{r.line}</p>
        <Button ref={ref} size="lg" full className="mt-6" style={{ animation: 'cz-rise .5s 2s both' }} onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** New belongings turn over one at a time and can be put on straight away. */
function ItemReveal({ c, remaining, onDone }: P<'item'>) {
  const [i, setI] = useState(0)
  const items = c.ids.map((id) => itemById.get(id)).filter((x) => !!x)
  const item = items[i]
  const equip = useGameStore((s) => s.equip)
  const react = useUiStore((s) => s.novaReact)
  const ref = useScene([15, 60, 30], 1300)
  const more = i < items.length - 1
  const go = () => (more ? setI(i + 1) : onDone())
  useEffect(() => { if (i) haptic([15, 60, 30]) }, [i])
  if (!item) return null
  const col = RARITY_COLOR[item.rarity]
  return (
    <Shell label={`New item: ${item.name}`} onSkip={onDone} bg={`radial-gradient(80% 50% at 50% 42%, ${col}30 0%, transparent 72%), #070a15`}>
      <div key={item.id} className="relative flex w-full max-w-[320px] flex-col items-center text-center" onClick={stop}>
        <p className="micro" style={{ color: col, animation: 'cz-rise .4s .1s both' }}>{item.rarity} · {SLOT_LABEL[item.slot]}</p>
        <div className="relative my-6 flex h-[210px] w-[210px] items-center justify-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true" style={{ animation: 'cz-pop .6s .2s both' }}>
            <g style={{ transformOrigin: '50px 50px', animation: 'cz-halo 26s linear infinite' }}>{Array.from({ length: 12 }, (_, k) => <path key={k} d="M50 50 L46 -4 L54 -4 Z" fill={col} opacity=".14" transform={`rotate(${k * 30} 50 50)`} />)}</g>
            <polygon points="50,8 87,29 87,71 50,92 13,71 13,29" fill="#0d1124" stroke={col} strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <div className="relative flex items-center justify-center" style={{ animation: 'cz-turn .9s .35s cubic-bezier(.2,.9,.3,1) both' }}><ItemPreview item={item} size={118} /></div>
        </div>
        <h2 className="text-[1.5rem] font-bold leading-tight" style={{ animation: 'cz-rise .5s .9s both' }}>{item.name}</h2>
        <p className="mt-1 text-ink2" style={{ animation: 'cz-rise .5s 1s both' }}>{item.collection} collection{items.length > 1 ? ` · ${i + 1} of ${items.length}` : ''}</p>
        <div className="mt-6 flex w-full gap-2" style={{ animation: 'cz-rise .5s 1.1s both' }}>
          <Button variant="secondary" size="lg" className="flex-1" onClick={() => { equip(item.slot, item.key); react('love', NOVA_LINES.equip[0]); go() }}>Equip</Button>
          <Button ref={ref} size="lg" className="flex-1" onClick={go}>{more ? 'Next' : next(remaining)}</Button>
        </div>
      </div>
    </Shell>
  )
}

function SkillCard({ c, remaining, onDone }: P<'skill'>) {
  const skill = useGameStore((s) => s.skills[c.skillId])
  const ref = useScene([20, 40, 30], 80)
  const color = skill?.color ?? '#A996FF'
  return (
    <Shell label="Skill level up" onSkip={onDone} bg="rgba(5,7,15,0.95)">
      <Embers n={12} color={color} />
      <div className="relative flex w-full max-w-[300px] flex-col items-center gap-3 text-center" onClick={stop}>
        <span className="absolute top-[8px] h-24 w-24 rounded-full border-2" style={{ borderColor: color, animation: 'cz-ring 1s .2s ease-out both' }} />
        <div style={{ animation: 'cz-pop .6s .1s cubic-bezier(.2,1.3,.3,1) both' }}>{skill && <SkillTile icon={skill.icon} color={skill.color} size={72} />}</div>
        <div style={{ animation: 'cz-rise .5s .5s both' }}>
          <p className="micro" style={{ color }}>Skill level up</p>
          <h2 className="mt-1 text-[1.5rem] font-bold">{skill?.name ?? 'Skill'}</h2>
          <p className="num mt-1 text-[1.125rem] font-bold" style={{ color }}>{c.from} → {c.to}</p>
        </div>
        <Button ref={ref} size="lg" full className="mt-2" onClick={onDone}>{next(remaining)}</Button>
      </div>
    </Shell>
  )
}

/** Gold banner: not modal, so it never blocks the app. Auto-dismisses. */
function UnlockBanner({ c, onDone }: { c: Extract<Celebration, { type: 'unlock' }>; onDone: () => void }) {
  const reduced = useReducedMotion()
  useEffect(() => { haptic([25, 50, 25]); const t = setTimeout(onDone, reduced ? 3200 : 3900); return () => clearTimeout(t) }, [onDone, reduced])
  const color = c.color ?? GOLD
  return (
    <motion.div
      role="status" aria-label={`Unlocked: ${c.title}`}
      className="fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[85] mx-auto w-[calc(100%-1.5rem)] max-w-[420px]"
      initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -90, opacity: 0 }}
      transition={reduced ? { duration: 0.15 } : { type: 'spring', stiffness: 320, damping: 26 }}
    >
      <button type="button" onClick={onDone} className="press relative flex w-full items-center gap-3 overflow-hidden rounded-[18px] border px-3 py-3 text-left"
        style={{ borderColor: `${color}88`, background: 'linear-gradient(135deg,#2a2210 0%,#15121c 60%)', boxShadow: '0 12px 40px -12px rgba(0,0,0,.8)' }}>
        <span className="cz-sweep pointer-events-none absolute inset-y-0 w-1/3" aria-hidden="true" />
        <span className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2" style={{ borderColor: color, animation: 'cz-ring .9s .35s ease-out both' }} />
          <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px]" style={{ background: `${color}22`, border: `1.5px solid ${color}`, color, animation: 'cz-flip .8s .15s cubic-bezier(.2,.8,.2,1) both' }}><Icon name={c.icon} size={26} /></span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="micro block" style={{ color }}>Unlocked</span>
          <span className="block truncate font-semibold text-ink">{c.title}</span>
          <span className="block truncate text-[0.8125rem] text-ink2">{c.subtitle}</span>
        </span>
      </button>
    </motion.div>
  )
}

/** Plays the head of the celebration queue, one moment at a time. */
export function CelebrationHost() {
  const queue = useUiStore((s) => s.celebrations)
  const shift = useUiStore((s) => s.shiftCelebration)
  const cur = queue[0]
  const seq = useRef<{ cur?: Celebration; n: number }>({ n: 0 })
  if (seq.current.cur !== cur) seq.current = { cur, n: seq.current.n + 1 }
  const p = { remaining: queue.length, onDone: shift }
  const k = `c${seq.current.n}`
  return (
    <AnimatePresence mode="wait">
      {cur?.type === 'level' && <LevelCinema key={k} c={cur} {...p} />}
      {cur?.type === 'evolve' && <EvolveCinema key={k} c={cur} {...p} />}
      {cur?.type === 'intro' && <BossIntro key={k} c={cur} {...p} />}
      {cur?.type === 'boss' && <BossVictory key={k} c={cur} {...p} />}
      {cur?.type === 'campaign' && <CampaignFinale key={k} c={cur} {...p} />}
      {cur?.type === 'region' && <RegionCharted key={k} c={cur} {...p} />}
      {cur?.type === 'item' && <ItemReveal key={k} c={cur} {...p} />}
      {cur?.type === 'skill' && <SkillCard key={k} c={cur} {...p} />}
      {cur?.type === 'unlock' && <UnlockBanner key={k} c={cur} onDone={shift} />}
    </AnimatePresence>
  )
}
