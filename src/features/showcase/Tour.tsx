import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/primitives'
import { useGameStore, type GameStore } from '../../store/useGameStore'
import { TOUR_END, useUiStore } from '../../store/useUiStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { defeatedBossIds } from '../../domain/bosses'

/** `mark` changes when the step has been done; a step without one is done once its cinematic has played. */
interface Step { path: string; title: string; body: string; spot: string[]; side: 'top' | 'bottom'; mark?: (s: GameStore) => string | number }

/** A short voyage, each leg finished by doing the thing. About 80 seconds at an easy pace. */
export const TOUR: Step[] = [
  { path: '/hangar', side: 'top', title: 'Launch your ship', body: 'Real missions built it. Take it out.', spot: ['[data-tour="launch"]'] },
  { path: '/', side: 'top', title: 'Complete a mission', body: 'Say you did this one for real. Claim it.', spot: ['section[aria-label="Missions"] li:nth-child(2) button[aria-label^="Complete "]', 'section[aria-label="Missions"] button[aria-label^="Complete "]'], mark: (s) => s.completions.length },
  { path: '/hangar', side: 'top', title: 'Upgrade the engine', body: 'Your coins buy range. Range buys worlds.', spot: ['[data-tour="upgrade"]'], mark: (s) => s.ship.engine },
  { path: '/map?go=city', side: 'top', title: 'Jump to hyperspace', body: 'Clockwork City just came into range.', spot: ['[data-tour="travel"]'], mark: (s) => s.mapAt },
  { path: '/map?go=cradle', side: 'top', title: 'Follow the unknown signal', body: 'Nobody has charted this one. Go and look.', spot: ['[data-tour="travel"]'], mark: (s) => s.mapAt },
  { path: '/bosses/titan', side: 'bottom', title: 'One hit left', body: 'A real revision session fires the last shot.', spot: ['section[aria-label="Your attacks"] button[aria-label^="Complete "]'], mark: (s) => defeatedBossIds(s).length },
]

const WON: Step = { path: '/bosses/titan', side: 'bottom', title: 'You felled the Titan', body: 'That revision was the last shot. Watch it again.', spot: ['[data-tour="replay"]'] }

export function Tour() {
  const step = useUiStore((s) => s.tour)
  if (step === null) return null
  return step >= TOUR_END ? <Finish /> : <Stop key={step} i={step} />
}

function Stop({ i }: { i: number }) {
  // a revision mission in leg two may already have finished the Titan; then this stop replays the win
  const [won] = useState(() => TOUR[i].path === '/bosses/titan' && defeatedBossIds(useGameStore.getState()).includes('titan'))
  const st = won ? WON : TOUR[i]
  const nav = useNavigate()
  const { pathname, search } = useLocation()
  const reduced = useReducedMotion()
  const setTour = useUiStore((s) => s.setTour)
  const busy = useUiStore((s) => s.celebrations.length > 0)
  const mark = useGameStore((s) => (st.mark ? st.mark(s) : 0))
  const start = useRef({ mark })
  const [box, setBox] = useState<DOMRect | null>(null)
  const [poked, setPoked] = useState(false)
  useEffect(() => { if (busy && !st.mark) setPoked(true) }, [busy, st.mark])
  const done = st.mark ? mark !== start.current.mark : poked

  useEffect(() => { if (pathname + search !== st.path) nav(st.path) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // follow the thing being pointed at; scroll to it once
  useEffect(() => {
    let scrolled = false
    const find = () => { for (const q of st.spot) { const el = document.querySelector<HTMLElement>(q); if (el) return el } return null }
    const tick = () => {
      const el = find()
      if (!el) { setBox(null); return }
      const r = el.getBoundingClientRect()
      if (!scrolled) { scrolled = true; if (r.top < 150 || r.bottom > innerHeight - 170) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }) }
      setBox((b) => (b && Math.abs(b.top - r.top) < 1 && Math.abs(b.left - r.left) < 1 && b.width === r.width ? b : r))
    }
    const iv = setInterval(tick, 120)
    return () => clearInterval(iv)
  }, [st, reduced])
  // move on once the moment has played out
  useEffect(() => {
    if (!done || busy) return
    const t = setTimeout(() => { if (!useUiStore.getState().celebrations.length) setTour(i + 1) }, 1500)
    return () => clearTimeout(t)
  }, [done, busy, i, setTour])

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
          <Button variant="secondary" className="!px-3.5" onClick={() => setTour(i + 1)}>{done ? 'Next' : 'Skip'}</Button>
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
        <h2 className="text-[1.125rem] font-bold">That is one voyage</h2>
        <p className="mt-1 text-ink2">Keep flying this sample ship, or go and start your own.</p>
        <div className="mt-4 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => setTour(null)}>Keep exploring</Button><Button className="flex-1" onClick={() => { setTour(null); exit(); location.hash = '#/' }}>Exit showcase</Button></div>
      </div>
    </section>
  )
}
