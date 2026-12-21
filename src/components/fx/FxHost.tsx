import { motion } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { useUiStore, type FxEvent, type Flight } from '../../store/useUiStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'

function Burst({ e, reduced }: { e: FxEvent; reduced: boolean }) {
  const parts = useMemo(
    () => Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.5
      const d = 34 + Math.random() * 30
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d - 8, c: i % 2 ? '#19D9A2' : '#A996FF', s: 4 + Math.random() * 3 }
    }), [],
  )
  return (
    <div className="pointer-events-none fixed z-[70]" style={{ left: e.x, top: e.y }} aria-hidden="true">
      {!reduced && parts.map((p, i) => (
        <motion.span
          key={i} className="absolute rounded-full"
          style={{ width: p.s, height: p.s, background: p.c, left: -p.s / 2, top: -p.s / 2 }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.dx, y: p.dy, opacity: 0, scale: 0.4 }}
          transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
        />
      ))}
      <motion.span
        className="num absolute -translate-x-1/2 whitespace-nowrap text-[1.125rem] font-bold"
        style={{ color: e.color, textShadow: '0 2px 12px rgba(0,0,0,0.6)' }}
        initial={{ y: 0, opacity: 0 }}
        animate={reduced ? { opacity: [0, 1, 1, 0] } : { y: -52, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.1, times: [0, 0.15, 0.7, 1] }}
      >
        {e.text}
      </motion.span>
    </div>
  )
}

/** XP orbs travel from the completed quest to the player's bar (or the top of the screen). */
function Flight({ f, reduced }: { f: Flight; reduced: boolean }) {
  useEffect(() => {
    if (reduced) return
    const target = document.querySelector('[data-xp-target]') as HTMLElement | null
    const r = target?.getBoundingClientRect()
    const onScreen = r && r.bottom > 0 && r.top < window.innerHeight
    const tx = onScreen ? r.left + Math.min(r.width * 0.6, 220) : window.innerWidth / 2
    const ty = onScreen ? r.top + r.height / 2 : 28
    const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-flight="${f.id}"] > i`))
    const anims = els.map((el, i) => {
      const dx = tx - f.x, dy = ty - f.y
      const lift = -40 - (i % 3) * 18
      const side = (i - f.orbs / 2) * 9
      return el.animate([
        { transform: 'translate(0,0) scale(.6)', opacity: 0 },
        { transform: `translate(${side}px, ${lift}px) scale(1)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 1, offset: 0.92 },
        { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: 0 },
      ], { duration: 780 + i * 45, delay: 180 + i * 35, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' })
    })
    let pulsed = false
    const t = setTimeout(() => {
      if (pulsed || !target) return
      pulsed = true
      target.classList.remove('xp-pulse'); void target.offsetWidth; target.classList.add('xp-pulse')
      setTimeout(() => target.classList.remove('xp-pulse'), 600)
    }, 180 + 780 + f.orbs * 25)
    return () => { clearTimeout(t); anims.forEach((a) => a.cancel()) }
  }, [f, reduced])
  if (reduced) return null
  return (
    <div className="pointer-events-none fixed z-[69]" style={{ left: f.x, top: f.y }} data-flight={f.id} aria-hidden="true">
      {Array.from({ length: f.orbs }, (_, i) => (
        <i key={i} className="absolute block rounded-full" style={{ left: -4, top: -4, width: 8, height: 8, opacity: 0, background: i % 2 ? '#19D9A2' : '#A996FF', boxShadow: `0 0 10px ${i % 2 ? '#19D9A2' : '#A996FF'}` }} />
      ))}
    </div>
  )
}

export function FxHost() {
  const fx = useUiStore((s) => s.fx)
  const flights = useUiStore((s) => s.flights)
  const reduced = useReducedMotion()
  return (
    <>
      {fx.map((e) => <Burst key={e.id} e={e} reduced={reduced} />)}
      {flights.map((f) => <Flight key={f.id} f={f} reduced={reduced} />)}
    </>
  )
}
