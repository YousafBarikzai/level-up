import { useRef, useState, type ReactNode } from 'react'
import { MyShip } from '../../components/ship/Ship'
import type { ShipLook } from '../../components/ship/shipArt'
import { haptic } from '../../hooks/useFeedback'

/** The bay itself. Drag the ship to turn it, tap it to rev the engines. */
export function ShipBay({ over, size = 210, shieldOn, pop = 0, onRev, children, className = 'h-[380px]' }: {
  over?: Partial<ShipLook>; size?: number; shieldOn?: boolean; pop?: number; onRev?: () => void; children?: ReactNode; className?: string
}) {
  const el = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const [thrust, setThrust] = useState<'idle' | 'full'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const tilt = (x: number, y: number) => { if (el.current) el.current.style.transform = x || y ? `perspective(700px) rotateY(${x}deg) rotateX(${y}deg)` : '' }
  const rev = () => { haptic([8, 40, 16]); setThrust('full'); onRev?.(); clearTimeout(timer.current); timer.current = setTimeout(() => setThrust('idle'), 1200) }
  return (
    <section aria-label="Ship bay" className={`relative overflow-hidden rounded-[20px] ${className}`} style={{ background: 'linear-gradient(180deg,#0a0f22,#161f42 58%,#0c1128)' }}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 360 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 0 H360 V250 H0 Z" fill="#101735" />
        <path d="M70 0 H290 L270 226 H90 Z" fill="#070b19" /><path d="M70 0 L90 226 M290 0 L270 226" stroke="#F5C451" strokeWidth="3" opacity=".75" />
        {[...Array(26)].map((_, i) => <circle key={i} cx={92 + ((i * 67) % 176)} cy={(i * 41) % 210} r={0.8 + (i % 3) * 0.4} fill="#fff" opacity={0.4 + (i % 4) * 0.14} />)}
        {[20, 330].map((x) => <g key={x}><rect x={x - 14} y="24" width="38" height="180" rx="6" fill="#1a2350" />{[40, 76, 112, 148].map((y, i) => <rect key={y} className={i % 2 ? 'sh-blink' : ''} style={{ animationDelay: `${i * 0.4}s` }} x={x - 6} y={y} width="22" height="8" rx="4" fill={i % 2 ? '#8CF7D6' : '#5B6CE8'} />)}</g>)}
        <path d="M0 380 L90 226 H270 L360 380 Z" fill="#1b2550" /><path d="M0 250 L90 226 L0 380 Z M360 250 L270 226 L360 380 Z" fill="#131a3a" />
        <g stroke="#3f4f9c" strokeWidth="1.4" opacity=".8"><path d="M126 226 L72 380 M162 226 L144 380 M198 226 L216 380 M234 226 L288 380 M78 246 H282 M56 284 H304 M28 332 H332" /></g>
        <ellipse cx="180" cy="318" rx="106" ry="24" fill="#070b19" opacity=".55" /><ellipse cx="180" cy="318" rx="112" ry="27" fill="none" stroke="#F5C451" strokeWidth="2" strokeDasharray="14 9" opacity=".8" />
      </svg>
      <div className="absolute inset-x-0 flex justify-center" style={{ top: '46%', marginTop: -size * 0.6 }}>
        <div className="sh-hover">
          <button ref={el} type="button" aria-label="Rev the engines" className="block cursor-grab touch-pan-y" style={{ transition: 'transform .35s var(--ease-out)' }}
            onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerMove={(e) => { const d = drag.current; if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (Math.abs(x) + Math.abs(y) > 8) d.moved = true; if (d.moved) tilt(Math.max(-52, Math.min(52, x * 0.55)), Math.max(-26, Math.min(26, -y * 0.3))) }}
            onPointerUp={() => { tilt(0, 0) }} onPointerCancel={() => { drag.current = null; tilt(0, 0) }}
            onClick={() => { const moved = drag.current?.moved; drag.current = null; if (!moved) rev() }}>
            <span key={pop} className={`block ${pop ? 'equip-pop' : ''}`}><MyShip size={size} thrust={thrust} shieldOn={shieldOn} over={over} /></span>
          </button>
        </div>
      </div>
      {children}
    </section>
  )
}
