import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Place, Stars } from '../../components/space/Place'
import { MyShip } from '../../components/ship/Ship'
import { LiveNova } from '../../components/fx/Nova'
import { CoinPill, FramedAvatar, Nameplate, usePlayerLook } from '../../components/ui/PlayerParts'
import { NOVA_LINES } from '../../domain/cosmetics'
import { coinBalance } from '../../domain/coins'
import { regionByKey } from '../../domain/map'
import type { Objective } from '../../domain/objective'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore, type NovaMood } from '../../store/useUiStore'
import { haptic } from '../../hooks/useFeedback'

/** The course from here to there, in percent of the window. */
const A = [15, 66], B = [44, 24], C = [80, 41]
const at = (t: number) => { const u = 1 - t; return [u * u * A[0] + 2 * u * t * B[0] + t * t * C[0], u * u * A[1] + 2 * u * t * B[1] + t * t * C[1]] }
const heading = (t: number) => { const u = 1 - t; const dx = 2 * u * (B[0] - A[0]) + 2 * t * (C[0] - B[0]), dy = 2 * u * (B[1] - A[1]) + 2 * t * (C[1] - B[1]); return (Math.atan2(dx * 3.8, -dy * 3.9) * 180) / Math.PI }
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** The view from the bridge. The ship really is as far along the course as the player is. */
export function FlightView({ objective: o, level, mood }: { objective: Objective; level: number; mood?: NovaMood }) {
  const s = useGameStore()
  const me = usePlayerLook()
  const nova = useUiStore((u) => u.nova)
  const react = useUiStore((u) => u.novaReact)
  const talk = useUiStore((u) => u.openTalk)
  const [boost, setBoost] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const here = regionByKey.get(s.mapAt) ?? regionByKey.get('camp')!
  const to = o.target
  const same = to?.region.key === here.key
  const t = Math.min(1, Math.max(0, o.pct)) * 0.66 + 0.16
  const [x, y] = at(t)
  const size = 92 + o.pct * 38
  const rev = () => { haptic([8, 30, 14]); setBoost((n) => n + 1); react(pick<NovaMood>(['happy', 'love', 'surprised']), pick(NOVA_LINES.ship), 2400); clearTimeout(timer.current); timer.current = setTimeout(() => setBoost(0), 1300) }
  return (
    <section aria-label="Bridge" className="relative h-[392px] overflow-hidden bg-[#060814]">
      <div className="absolute inset-x-0 top-0 h-[318px]">
        <Stars hue={to?.region.hue ?? here.hue} hue2={here.hue} fast={boost > 0} />
        <div className="absolute" style={{ left: '-19%', top: '56%' }} aria-hidden="true"><Place k={here.key} size={190} /></div>
        {to && !same && (
          <>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={`M${A} Q${B} ${C}`} fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="2.5" strokeDasharray="1 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path d={`M${A} Q${A[0] + (B[0] - A[0]) * t} ${A[1] + (B[1] - A[1]) * t} ${x} ${y}`} fill="none" stroke={to.region.hue} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <Link to={`/map?go=${to.region.key}`} aria-label={to.hidden ? 'Unknown signal, see it on the galaxy map' : `${to.region.name}, see it on the galaxy map`} className="press absolute flex flex-col items-center" style={{ left: '80%', top: '41%', width: 150, marginLeft: -75, marginTop: -size / 2 }}>
              <Place k={to.hidden ? 'unknown' : to.region.key} size={size} />
              <span className="mt-1 whitespace-nowrap rounded-full bg-black/55 px-2.5 py-0.5 text-[0.8125rem] font-bold">{to.hidden ? 'Unknown signal' : to.region.name}</span>
            </Link>
          </>
        )}
        <button type="button" aria-label={`Fire up ${s.ship.name}`} onClick={rev} className="absolute h-[124px] w-[100px]" style={{ left: `${same || !to ? 50 : x}%`, top: `${same || !to ? 40 : y}%`, marginLeft: -50, marginTop: -62, transition: 'left 1.4s var(--ease-out), top 1.4s var(--ease-out)' }}>
          <span className="sh-hover flex justify-center"><span className="block" style={{ transform: `rotate(${same || !to ? 0 : heading(t).toFixed(0)}deg)`, transition: 'transform 1.4s var(--ease-out)' }}><MyShip size={96} thrust={boost ? 'full' : 'idle'} /></span></span>
        </button>
      </div>
      {/* window frame */}
      <svg className="pointer-events-none absolute inset-x-0 top-0 h-[318px] w-full" viewBox="0 0 360 318" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0 H360 V72 L352 80 V262 L322 296 H38 L8 262 V80 L0 72 Z M0 0" fill="none" stroke="#2b3563" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        <path d="M0 74 L8 82 V264 L40 300 H320 L352 264 V82 L360 74 V318 H0 Z" fill="#0d1226" />
        <path d="M60 300 H140 M220 300 H300" stroke="#F5C451" strokeWidth="2" opacity=".7" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#05070f] to-transparent" />
      <div className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 pt-[calc(var(--sat)+10px)]">
        <Link to="/profile" aria-label="Open your profile" className="press flex min-w-0 flex-1 items-center gap-3">
          <FramedAvatar icon={me.icon} color={me.color} frame={me.frame} emblem={me.emblem} size={44} />
          <span className="flex min-w-0 flex-col items-start"><Nameplate plate={me.plate} className="text-[1rem] font-bold leading-tight">{me.name}</Nameplate><span className="num mt-0.5 truncate text-[0.8125rem] font-semibold text-gold">{me.titleOf(level)}</span></span>
        </Link>
        <Link to="/shop" aria-label={`Shop, ${coinBalance(s)} coins`} className="press flex min-h-11 items-center"><CoinPill amount={coinBalance(s)} /></Link>
      </div>
      {/* the console, where Nova sits */}
      <div className="absolute inset-x-0 bottom-0 h-[92px]" style={{ background: 'linear-gradient(180deg,#141b38,#0d1226 60%,var(--color-bg))' }}>
        <span className="absolute inset-x-0 top-0 h-px bg-[#3a4680]" />
        <div className="absolute bottom-1 left-3"><LiveNova size={108} mood={mood} /></div>
        <div className="absolute inset-y-0 left-[124px] right-4 flex items-center" aria-live="polite">
          <AnimatePresence mode="wait">
            {nova.line ? (
              <motion.button key={nova.key} type="button" aria-label={`Talk to Nova. ${nova.line}`} onClick={() => talk()} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="press relative min-h-11 rounded-[14px] bg-[#F4F5FF] px-3.5 py-2 text-left text-[0.8125rem] font-semibold leading-snug text-[#1a1d33]">
                {nova.line}<span className="absolute -left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-[#F4F5FF]" />
              </motion.button>
            ) : (
              <motion.button key="talk" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} onClick={() => talk()} className="press flex h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-[0.875rem] font-semibold"><MessageCircle size={17} className="text-violet-soft" />Talk to Nova</motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
