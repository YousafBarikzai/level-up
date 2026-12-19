import { motion } from 'motion/react'
import { useMemo } from 'react'
import { useUiStore, type FxEvent } from '../../store/useUiStore'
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

export function FxHost() {
  const fx = useUiStore((s) => s.fx)
  const reduced = useReducedMotion()
  return <>{fx.map((e) => <Burst key={e.id} e={e} reduced={reduced} />)}</>
}
