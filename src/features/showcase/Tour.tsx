import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/primitives'
import { useGameStore, type GameStore } from '../../store/useGameStore'
import { TOUR_END, useUiStore } from '../../store/useUiStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useQuestToggle } from '../../hooks/useComplete'
import { treeUnlockCount } from '../../domain/trees'
import { defeatedBossIds } from '../../domain/bosses'
import { levelFromXp } from '../../domain/levels'
import { totalXp } from '../../domain/progress'

interface Step { path: string; title: string; body: string; spot?: string[]; side: 'top' | 'bottom'; mark?: (s: GameStore) => string | number; cta?: string }

/** Seven short stops, each finished by doing the thing. About 75 seconds at an easy pace. */
export const TOUR: Step[] = [
  { path: '/', side: 'bottom', title: 'Meet Nova', body: 'Tap, drag or keep poking. They notice.', spot: ['[aria-label="Talk to Nova"]'] },
  { path: '/', side: 'top', title: 'Finish something real', body: 'Tap a hexagon to claim a mission.', spot: ['section[aria-label="Missions"] li:nth-child(2) button[aria-label^="Complete "]', 'section[aria-label="Missions"] button[aria-label^="Complete "]'], mark: (s) => s.completions.length },
  { path: '/nova', side: 'bottom', title: 'Dress your companion', body: 'Everything here was earned. Try something on.', spot: ['button[aria-label$=", owned"]'], mark: (s) => JSON.stringify(s.cosmetics) },
  { path: '/skills/rev', side: 'top', title: 'Grow a skill tree', body: 'The gold node is ready. Unlock it.', spot: ['[data-tour="unlock"]'], mark: (s) => treeUnlockCount(s.trees) },
  { path: '/map', side: 'top', title: 'Explore the map', body: 'Tap Voice Harbour, then Travel.', spot: ['[data-tour="travel"]', 'button[aria-label^="Voice Harbour"]'], mark: (s) => s.mapAt },
  { path: '/bosses/titan', side: 'bottom', title: 'One hit left', body: 'A real revision session is the final blow.', spot: ['section[aria-label="Your attacks"] button[aria-label^="Complete "]'], mark: (s) => defeatedBossIds(s).length },
  { path: '/', side: 'bottom', title: 'And the big moment', body: 'All that effort adds up.', cta: 'Level up', mark: (s) => levelFromXp(totalXp(s)).level },
]

const WON: Step = { path: '/bosses/titan', side: 'bottom', title: 'You felled the Titan', body: 'That revision was the last blow. Watch it again.', spot: ['[data-tour="replay"]'] }

export function Tour() {
  const step = useUiStore((s) => s.tour)
  if (step === null) return null
  return step >= TOUR_END ? <Finish /> : <Stop key={step} i={step} />
}

function Stop({ i }: { i: number }) {
  // a revision mission in step two may already have finished the Titan; then this stop replays the win
  const [won] = useState(() => TOUR[i].path === '/bosses/titan' && defeatedBossIds(useGameStore.getState()).includes('titan'))
  const st = won ? WON : TOUR[i]
  const nav = useNavigate()
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const setTour = useUiStore((s) => s.setTour)
  const busy = useUiStore((s) => s.celebrations.length > 0)
  const mark = useGameStore((s) => (st.mark ? st.mark(s) : 0))
  const start = useRef({ mark })
  const toggle = useQuestToggle()
  const [box, setBox] = useState<DOMRect | null>(null)
  const [poked, setPoked] = useState(false)
  useEffect(() => { if (busy && won) setPoked(true) }, [busy, won])
  const done = st.mark ? mark !== start.current.mark : poked

  useEffect(() => { if (pathname !== st.path) nav(st.path) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // follow the thing being pointed at; scroll to it once
  useEffect(() => {
    let scrolled = false
    const find = () => { for (const q of st.spot ?? []) { const el = document.querySelector<HTMLElement>(q); if (el) return el } return null }
    const tick = () => {
      const el = find()
      if (!el) { setBox(null); return }
      const r = el.getBoundingClientRect()
      if (!scrolled) { scrolled = true; if (r.top < 150 || r.bottom > innerHeight - 170) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }) }
      setBox((b) => (b && Math.abs(b.top - r.top) < 1 && Math.abs(b.left - r.left) < 1 && b.width === r.width ? b : r))
    }
    const iv = setInterval(tick, 120)
    const onTap = (e: Event) => { if (!st.mark && (e.target as Element).closest?.('[aria-label="Talk to Nova"]')) setPoked(true) }
    document.addEventListener('click', onTap)
    return () => { clearInterval(iv); document.removeEventListener('click', onTap) }
  }, [st, reduced])
  // move on once the moment has played out
  useEffect(() => {
    if (!done || busy) return
    const t = setTimeout(() => { if (!useUiStore.getState().celebrations.length) setTour(i + 1) }, st.mark ? 2600 : 2200)
    return () => clearTimeout(t)
  }, [done, busy, i, setTour, st.mark])

  const cta = () => {
    const g = useGameStore.getState()
    const info = levelFromXp(totalXp(g))
    toggle(g.addQuest({ title: 'A big breakthrough', skillIds: [], difficulty: 'epic', customXp: Math.max(1, info.xpRemaining), recurrence: 'once', tier: 'side' }), false, { x: innerWidth / 2, y: innerHeight * 0.55 })
  }
  if (busy) return null
  return (
    <>
      {box && !done && box.width > 0 && (
        <span aria-hidden="true" className="nv-pulse pointer-events-none fixed z-40 border-[3px] border-gold" style={{ left: box.left - 5, top: box.top - 5, width: box.width + 10, height: box.height + 10, borderRadius: box.width > 120 && box.height > 120 ? 999 : 16 }} />
      )}
      <motion.section role="dialog" aria-label={`Showcase step ${i + 1} of ${TOUR.length}`} aria-live="polite" initial={reduced ? { opacity: 0 } : { opacity: 0, y: st.side === 'top' ? -20 : 20 }} animate={{ opacity: 1, y: 0 }}
        className="facet absolute inset-x-3 z-40" style={{ ['--facet-line' as string]: 'var(--color-gold)', ['--facet-bg' as string]: '#1B1A2E', ...(st.side === 'top' ? { top: 'calc(var(--sat) + 62px)' } : { bottom: 'calc(var(--nav-h) + var(--sab) + 12px)' }) }}>
        <div className="flex items-center gap-3 p-3 pl-5">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold leading-tight">{done ? 'There it is' : st.title}</h2>
            <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink2">{done ? 'Moving on…' : st.body}</p>
            <div className="mt-2 flex gap-1" aria-hidden="true">{TOUR.map((_, k) => <span key={k} className={`h-1 flex-1 rounded-full ${k < i || (k === i && done) ? 'bg-gold' : k === i ? 'bg-gold/50' : 'bg-white/12'}`} />)}</div>
          </div>
          {st.cta && !done ? <Button onClick={cta}>{st.cta}</Button> : <Button variant="secondary" className="!px-3.5" onClick={() => setTour(i + 1)}>{done ? 'Next' : 'Skip'}</Button>}
        </div>
      </motion.section>
    </>
  )
}

function Finish() {
  const setTour = useUiStore((s) => s.setTour)
  const exit = useGameStore((s) => s.exitShowcase)
  return (
    <section role="dialog" aria-label="Showcase finished" className="facet absolute inset-x-3 z-40" style={{ ['--facet-line' as string]: 'var(--color-gold)', ['--facet-bg' as string]: '#1B1A2E', bottom: 'calc(var(--nav-h) + var(--sab) + 12px)' }}>
      <div className="p-5">
        <h2 className="text-[1.125rem] font-bold">That is Level Up</h2>
        <p className="mt-1 text-ink2">Keep exploring this sample hero, or go and start your own.</p>
        <div className="mt-4 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => setTour(null)}>Keep exploring</Button><Button className="flex-1" onClick={() => { setTour(null); exit() }}>Exit showcase</Button></div>
      </div>
    </section>
  )
}
