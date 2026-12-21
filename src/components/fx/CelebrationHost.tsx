import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import { useUiStore, type Celebration } from '../../store/useUiStore'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { rankForLevel } from '../../domain/levels'
import { novaStage } from '../../domain/cosmetics'
import { haptic } from '../../hooks/useFeedback'
import { Button, SkillTile } from '../ui/primitives'
import { BossArt } from '../ui/BossArt'
import { Icon } from '../ui/Icon'
import { CountUp } from './CountUp'
import { Nova } from './Nova'

const GOLD = '#F5C451'
const SHARDS = [
  'polygon(0 0, 60% 0, 40% 55%, 0 45%)',
  'polygon(60% 0, 100% 0, 100% 40%, 40% 55%)',
  'polygon(0 45%, 40% 55%, 55% 100%, 0 100%)',
  'polygon(40% 55%, 100% 40%, 100% 100%, 55% 100%)',
]
const FLING = [[-70, -50, -24], [64, -58, 20], [-56, 52, -16], [72, 44, 28]]

/** Dismisses with tap anywhere, Esc, or the Skip button. Never blocks input for longer than one tap. */
function useSkip(onSkip: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); onSkip() } }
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
        <span key={i} className="cz-ember absolute bottom-[-10px] rounded-full" style={{
          left: `${p.left}%`, width: p.size, height: p.size, background: p.c, boxShadow: `0 0 ${p.size * 3}px ${p.c}`,
          animation: `cz-ember ${p.dur}s ${p.delay}s ease-out both`, ['--dx' as string]: `${p.dx}px`,
        }} />
      ))}
    </div>
  )
}

function Shell({ label, onSkip, children, bg = 'radial-gradient(120% 80% at 50% 38%, #1a1530 0%, #070a15 70%), #070a15' }: {
  label: string; onSkip: () => void; children: React.ReactNode; bg?: string
}) {
  useSkip(onSkip)
  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label={label}
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden px-6"
      style={{ background: bg }} onClick={onSkip}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
    >
      <button
        type="button" onClick={(e) => { e.stopPropagation(); onSkip() }}
        className="press absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 h-11 rounded-full px-4 text-[0.8125rem] font-semibold text-ink2"
      >
        Skip
      </button>
      {children}
    </motion.div>
  )
}

function LevelCinema({ c, remaining, onDone }: { c: Extract<Celebration, { type: 'level' }>; remaining: number; onDone: () => void }) {
  const cosmetics = useGameStore((s) => s.cosmetics)
  const oldRank = rankForLevel(c.from)
  const newRank = rankForLevel(c.to)
  const rankUp = oldRank !== newRank
  const evolved = novaStage(c.to).stage > novaStage(c.from).stage
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    haptic([30, 60, 40, 80, 120])
    const t = setTimeout(() => ref.current?.focus(), 3700)
    return () => clearTimeout(t)
  }, [])
  return (
    <Shell label={`Level up. You reached level ${c.to}`} onSkip={onDone}>
      <div className="cz-rays pointer-events-none absolute left-1/2 top-[38%] h-[170vmax] w-[170vmax]" aria-hidden="true" />
      <Embers />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
        <div className="relative flex h-[190px] w-[190px] items-center justify-center">
          <span className="cz-ring absolute h-[150px] w-[150px] rounded-full border-2" style={{ borderColor: GOLD, animation: 'cz-ring 1.1s 1.35s ease-out both' }} />
          <span className="cz-ring absolute h-[150px] w-[150px] rounded-full border" style={{ borderColor: '#FFE08A', animation: 'cz-ring 1.3s 1.6s ease-out both' }} />
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <polygon points="50,5 91,27.5 91,72.5 50,95 9,72.5 9,27.5" fill="rgba(245,196,81,0.08)" stroke={GOLD} strokeWidth="2.6" strokeLinejoin="round"
              pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'draw 1.1s 0.35s cubic-bezier(.3,.7,.2,1) forwards' }} />
            <polygon points="50,15 82,33 82,67 50,85 18,67 18,33" fill="none" stroke="rgba(245,196,81,0.35)" strokeWidth="1"
              pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'draw 1.2s 0.7s ease-out forwards' }} />
          </svg>
          <div className="num relative h-[64px] w-[100px] overflow-hidden text-[3.5rem] font-bold leading-[64px]" style={{ color: GOLD }} aria-hidden="true">
            <span className="absolute inset-0" style={{ animation: 'cz-roll-out 0.5s 1.35s ease-in both' }}>{c.from}</span>
            <span className="absolute inset-0" style={{ animation: 'cz-roll-in 0.6s 1.5s cubic-bezier(.2,1.2,.3,1) both', opacity: 0 }}>{c.to}</span>
          </div>
        </div>
        <p className="micro cz-label mt-1" style={{ color: GOLD, animation: 'cz-track 1s 1.8s cubic-bezier(.2,.8,.2,1) both' }}>Level up</p>
        <h2 className="num mt-1 text-[1.875rem] font-bold leading-tight" style={{ animation: 'cz-rise .6s 1.95s both' }}>Level {c.to}</h2>
        <div className="relative mt-2 h-7 w-full" style={{ animation: 'cz-rise .5s 2.4s both' }}>
          <span className="absolute inset-0 text-ink3 transition-opacity" style={rankUp ? { animation: 'cz-fade-out .5s 2.9s forwards' } : { display: 'none' }}>{oldRank}</span>
          <span className="absolute inset-0 font-semibold" style={{ color: GOLD, ...(rankUp ? { opacity: 0, animation: 'cz-pop .6s 3.1s cubic-bezier(.2,1.3,.3,1) both' } : {}) }}>
            {rankUp ? <>New rank · {newRank}</> : newRank}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-1" style={{ animation: 'cz-nova-in .9s 2.9s cubic-bezier(.2,.9,.3,1) both' }}>
          <Nova size={76} mood="celebrate" stage={novaStage(c.to).stage} skin={cosmetics.nova} />
          <p className="max-w-[170px] rounded-2xl border border-line-strong bg-s2 px-3 py-2 text-left text-[0.8125rem] text-ink">
            {evolved ? <>I evolved into <b style={{ color: GOLD }}>{novaStage(c.to).name}</b>!</> : 'We did it. Together.'}
          </p>
        </div>
        <Button ref={ref} size="lg" full className="mt-5" style={{ animation: 'cz-rise .5s 3.6s both' }} onClick={onDone}>
          {remaining > 1 ? 'Next' : 'Continue'}
        </Button>
      </div>
    </Shell>
  )
}

function BossVictory({ c, remaining, onDone }: { c: Extract<Celebration, { type: 'boss' }>; remaining: number; onDone: () => void }) {
  const cosmetics = useGameStore((s) => s.cosmetics)
  const b = c.boss
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    haptic([40, 40, 80, 40, 160])
    const t = setTimeout(() => ref.current?.focus(), 2500)
    return () => clearTimeout(t)
  }, [])
  return (
    <Shell label={`Victory. ${b.name} defeated`} onSkip={onDone} bg={`radial-gradient(110% 80% at 50% 36%, ${b.color}33 0%, transparent 68%), #070a15`}>
      <div className="cz-flash pointer-events-none absolute inset-0 bg-white" aria-hidden="true" style={{ animation: 'cz-flash .5s .55s ease-out both' }} />
      <Embers n={20} color={b.color} />
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
        <div className="relative h-[170px] w-[170px]" style={{ animation: 'cz-shake .6s .1s ease-out both' }}>
          <div className="absolute inset-0" style={{ animation: 'cz-vanish .01s .6s forwards' }}>
            <BossArt art={b.art} color={b.color} size={170} hit={1} />
          </div>
          {SHARDS.map((clip, i) => (
            <div key={i} className="absolute inset-0 opacity-0" style={{
              clipPath: clip, animation: 'cz-shard 1.1s .6s cubic-bezier(.2,.7,.3,1) both',
              ['--sx' as string]: `${FLING[i][0]}px`, ['--sy' as string]: `${FLING[i][1]}px`, ['--sr' as string]: `${FLING[i][2]}deg`,
            }}>
              <BossArt art={b.art} color={b.color} size={170} />
            </div>
          ))}
        </div>
        <h2 className="num mt-2 text-[2.25rem] font-bold leading-none tracking-[0.12em]" style={{ color: GOLD, animation: 'cz-slam .5s 1.05s cubic-bezier(.2,1.4,.3,1) both' }}>VICTORY</h2>
        <p className="mt-2 text-ink2" style={{ animation: 'cz-rise .5s 1.5s both' }}>{b.name} has fallen</p>
        <div className="num mt-3 rounded-2xl border px-5 py-2 text-[1.5rem] font-bold" style={{ borderColor: `${GOLD}66`, color: GOLD, background: 'rgba(245,196,81,0.08)', animation: 'cz-pop .5s 1.7s cubic-bezier(.2,1.3,.3,1) both' }}>
          +<CountUp value={b.xpReward} duration={900} /> XP
        </div>
        <div className="mt-2 flex items-center" style={{ animation: 'cz-nova-in .8s 2.1s cubic-bezier(.2,.9,.3,1) both' }}>
          <Nova size={64} mood="celebrate" stage={1} skin={cosmetics.nova} />
        </div>
        <Button ref={ref} size="lg" full className="mt-3" style={{ animation: 'cz-rise .5s 2.4s both' }} onClick={onDone}>
          {remaining > 1 ? 'Next' : 'Continue'}
        </Button>
      </div>
    </Shell>
  )
}

function SkillCard({ c, remaining, onDone }: { c: Extract<Celebration, { type: 'skill' }>; remaining: number; onDone: () => void }) {
  const skill = useGameStore((s) => s.skills[c.skillId])
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => { haptic([20, 40, 30]); const t = setTimeout(() => ref.current?.focus(), 80); return () => clearTimeout(t) }, [])
  const color = skill?.color ?? '#A996FF'
  return (
    <Shell label="Skill level up" onSkip={onDone} bg="rgba(5,7,15,0.94)">
      <Embers n={12} color={color} />
      <div className="relative flex w-full max-w-[300px] flex-col items-center gap-3 text-center" onClick={(e) => e.stopPropagation()}>
        <span className="cz-ring absolute top-[8px] h-24 w-24 rounded-full border-2" style={{ borderColor: color, animation: 'cz-ring 1s .2s ease-out both' }} />
        <div style={{ animation: 'cz-pop .6s .1s cubic-bezier(.2,1.3,.3,1) both' }}>{skill && <SkillTile icon={skill.icon} color={skill.color} size={72} />}</div>
        <div style={{ animation: 'cz-rise .5s .5s both' }}>
          <p className="micro" style={{ color }}>Skill level up</p>
          <h2 className="num mt-1 text-[1.5rem] font-bold">{skill?.name ?? 'Skill'} · Lv {c.to}</h2>
          <p className="mt-1 text-ink2">{c.from} → {c.to}</p>
        </div>
        <Button ref={ref} size="lg" full className="mt-2" onClick={onDone}>{remaining > 1 ? 'Next' : 'Continue'}</Button>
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
      <button type="button" onClick={onDone} className="cz-unlock press relative flex w-full items-center gap-3 overflow-hidden rounded-[18px] border px-3 py-3 text-left"
        style={{ borderColor: `${color}88`, background: 'linear-gradient(135deg,#2a2210 0%,#15121c 60%)', boxShadow: `0 12px 40px -12px ${color}99` }}>
        <span className="cz-sweep pointer-events-none absolute inset-y-0 w-1/3" aria-hidden="true" />
        <span className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
          <span className="cz-ring absolute inset-0 rounded-full border-2" style={{ borderColor: color, animation: 'cz-ring .9s .35s ease-out both' }} />
          <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px]" style={{ background: `${color}22`, border: `1.5px solid ${color}`, color, animation: 'cz-flip .8s .15s cubic-bezier(.2,.8,.2,1) both' }}>
            <Icon name={c.icon} size={26} />
          </span>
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
  const key = cur ? `${cur.type}-${JSON.stringify(cur).length}-${queue.length}-${cur.type === 'level' ? cur.to : cur.type === 'boss' ? cur.boss.id : cur.type === 'skill' ? cur.skillId + cur.to : cur.title}` : 'none'
  return (
    <AnimatePresence mode="wait">
      {cur?.type === 'level' && <LevelCinema key={key} c={cur} remaining={queue.length} onDone={shift} />}
      {cur?.type === 'boss' && <BossVictory key={key} c={cur} remaining={queue.length} onDone={shift} />}
      {cur?.type === 'skill' && <SkillCard key={key} c={cur} remaining={queue.length} onDone={shift} />}
      {cur?.type === 'unlock' && <UnlockBanner key={key} c={cur} onDone={shift} />}
    </AnimatePresence>
  )
}
