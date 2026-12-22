import { motion } from 'motion/react'
import { useReducedMotion } from '../../hooks/useReducedMotion'

/** The signature "Ascent Bar". */
export function AscentBar({
  value, size = 'md', color, label, sheen = false, skin = 'ascent',
}: { value: number; size?: 'sm' | 'md' | 'lg'; color?: string; label: string; sheen?: boolean; skin?: string }) {
  const reduced = useReducedMotion()
  const pct = Math.max(0, Math.min(1, value)) * 100
  const h = skin !== 'ascent' ? 'h-3.5' : size === 'sm' ? 'h-1.5' : size === 'md' ? 'h-2' : 'h-2.5'
  return (
    <div
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
      className={`relative w-full overflow-hidden bg-white/[0.09] ${h} ${skin === 'segments' ? 'rounded-[4px]' : 'rounded-full'}`}
    >
      <motion.div
        className={`relative h-full ${skin === 'segments' ? 'rounded-[4px]' : 'rounded-full'} xb-${skin} ${sheen && !reduced ? 'sheen' : ''}`}
        style={skin !== 'ascent' ? undefined : { background: color ?? 'linear-gradient(90deg, var(--color-violet), var(--color-emerald))' }}
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={reduced ? { duration: 0.15 } : { type: 'spring', stiffness: 90, damping: 18 }}
      />
      {skin === 'segments' && <span className="xb-cells absolute inset-0" />}
    </div>
  )
}

/** Hexagon level badge. */
export function LevelCrest({ level, size = 56, gold }: { level: number; size?: number; gold?: boolean }) {
  const stroke = gold ? 'var(--color-gold)' : 'url(#crestGrad)'
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} aria-label={`Level ${level}`} role="img">
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0">
        <defs>
          <linearGradient id="crestGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#7C5CFF" /><stop offset="1" stopColor="#19D9A2" />
          </linearGradient>
        </defs>
        <polygon points="50,5 91,27.5 91,72.5 50,95 9,72.5 9,27.5" fill={gold ? 'rgba(245,196,81,0.10)' : 'rgba(124,92,255,0.10)'} stroke={stroke} strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <span className="num relative font-bold leading-none" style={{ fontSize: size * 0.38, color: gold ? 'var(--color-gold)' : 'var(--color-ink)' }}>{level}</span>
    </div>
  )
}
