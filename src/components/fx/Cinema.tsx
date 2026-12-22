import { motion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import type { Celebration } from '../../store/useUiStore'
import { haptic } from '../../hooks/useFeedback'
import { Scene } from '../art/Scene'

/** Shared parts of every full-screen moment: one skip rule, one focus rule, one frame. */
export const GOLD = '#F5C451'
export type P<T extends Celebration['type']> = { c: Extract<Celebration, { type: T }>; remaining: number; onDone: () => void }

/** Focus the main button once the scene has settled, so Enter always works. */
export function useScene(pattern: number[], focusAfter: number) {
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
export function useSkip(onSkip: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onSkip() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onSkip])
}

export function Embers({ n = 26, color = GOLD }: { n?: number; color?: string }) {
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

export function Shell({ label, onSkip, children, bg = 'radial-gradient(120% 80% at 50% 38%, #1a1530 0%, #070a15 70%), #070a15', scene, pad = true }: {
  label: string; onSkip: () => void; children: React.ReactNode; bg?: string; scene?: string; pad?: boolean
}) {
  useSkip(onSkip)
  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label={label}
      className={`fixed inset-0 z-[80] flex items-center justify-center overflow-hidden ${pad ? 'px-6' : ''}`}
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
export const next = (remaining: number) => (remaining > 1 ? 'Next' : 'Continue')
export const stop = (e: React.MouseEvent) => e.stopPropagation()

